export const themeKey = "morphkit-theme";

export const restoreTheme = `try {
  const theme = localStorage.getItem(${JSON.stringify(themeKey)});
  if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
} catch {}`;
