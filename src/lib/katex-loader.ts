let katexPromise: Promise<any> | null = null;

export const loadKatex = async (): Promise<any> => {
  if (!katexPromise) {
    katexPromise = (async () => {
      try {
        await import('katex/dist/katex.min.css');
      } catch {
        // Fallback if CSS import fails
      }
      const katexModule = await import('katex');
      return katexModule.default || katexModule;
    })();
  }
  return katexPromise;
};
