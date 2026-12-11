"""Train from the checked paraphrase corpus and optional tuning-only confusions."""

import argparse
import json
from pathlib import Path

from datasets import Dataset
from sentence_transformers import (
    SentenceTransformer,
    SentenceTransformerTrainer,
    SentenceTransformerTrainingArguments,
    export_dynamic_quantized_onnx_model,
    losses,
)
from sentence_transformers.training_args import BatchSamplers
from transformers import set_seed


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--registry", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--tuning-confusions", help="JSON object mapping expected IDs to mistaken IDs from the tuning run")
    parser.add_argument("--base-model", default="sentence-transformers/all-MiniLM-L6-v2")
    parser.add_argument("--seed", type=int, default=2957)
    parser.add_argument("--epochs", type=float, default=2)
    args = parser.parse_args()
    set_seed(args.seed)

    tools = read_json(args.registry)
    ids = sorted(tools)
    texts = [tools[key]["text"] for key in ids]
    corrections = read_json(args.tuning_confusions) if args.tuning_confusions else {}
    model = SentenceTransformer(args.base_model)
    vectors = model.encode(texts, normalize_embeddings=True)
    rows = []
    for index, key in enumerate(ids):
        negative = corrections.get(key)
        if negative not in tools or negative == key:
            eligible = [i for i, other in enumerate(ids) if other != key and tools[other]["input"] == tools[key]["input"]]
            negative = ids[max(eligible or [i for i in range(len(ids)) if i != index],
                               key=lambda i: float(vectors[i] @ vectors[index]))]
        for phrase in read_json(Path("data/paraphrases") / (key + ".json")):
            rows.append({"anchor": phrase, "positive": tools[key]["text"], "negative": tools[negative]["text"]})

    target = Path(args.output)
    config = SentenceTransformerTrainingArguments(
        output_dir=str(target / "checkpoints"),
        seed=args.seed,
        data_seed=args.seed,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=24,
        learning_rate=2e-5,
        batch_sampler=BatchSamplers.NO_DUPLICATES,
        report_to=[],
        save_strategy="no",
    )
    SentenceTransformerTrainer(
        model=model, args=config, train_dataset=Dataset.from_list(rows),
        loss=losses.MultipleNegativesRankingLoss(model),
    ).train()
    model.save_pretrained(str(target / "trained"))
    exported = SentenceTransformer(str(target / "trained"), backend="onnx")
    export_dynamic_quantized_onnx_model(exported, "avx2", str(target / "trained"), file_suffix="quantized")
    onnx_files = list((target / "trained").rglob("*quantized.onnx"))
    if len(onnx_files) != 1 or onnx_files[0].stat().st_size >= 30_000_000:
        raise RuntimeError("Expected one quantized ONNX encoder under 30 MB")
    print(onnx_files[0], onnx_files[0].stat().st_size, "bytes")


if __name__ == "__main__":
    main()
