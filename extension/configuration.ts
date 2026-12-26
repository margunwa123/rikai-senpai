const defaultConfig = {
  maxDictEntries: 7,
  onlyreading: false,
};
type MutableConfig = typeof defaultConfig;
type Config = Readonly<MutableConfig>;

// Simply wrapper which makes `sync.get` `Promise` based.
async function getStorage(): Promise<MutableConfig> {
  const config = await new Promise<MutableConfig>((resolve) => {
    chrome.storage.sync.get(defaultConfig, (cloudStorage) => {
      resolve(cloudStorage as MutableConfig);
    });
  });
  return config;
}

const configPromise: Promise<MutableConfig> = getStorage();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') {
    return;
  }
  void (async () => {
    const config = await configPromise;

    for (const [key, change] of Object.entries(changes)) {
      if (Object.hasOwn(defaultConfig, key)) {
        (config[key as keyof MutableConfig] as unknown) =
          change.newValue ?? defaultConfig[key as keyof MutableConfig];
      }
    }
  })();
});

const immutableConfigPromise = configPromise as Promise<Config>;
export { immutableConfigPromise as configPromise };
export type { Config };
