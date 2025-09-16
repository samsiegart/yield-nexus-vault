interface Keplr {
  // Add basic Keplr interface properties as needed
  enable: (chainId: string) => Promise<void>;
  getKey: (chainId: string) => Promise<any>;
  // Add more properties as needed
}

declare global {
  interface Window {
    keplr?: Keplr;
  }
}

export async function getKeplr(): Promise<Keplr | undefined> {
  if (window.keplr) {
    return window.keplr;
  }

  if (document.readyState === "complete") {
    return window.keplr;
  }

  return new Promise((resolve) => {
    const documentStateChange = (event: Event) => {
      if (
        event.target &&
        (event.target as Document).readyState === "complete"
      ) {
        resolve(window.keplr);
        document.removeEventListener("readystatechange", documentStateChange);
      }
    };

    document.addEventListener("readystatechange", documentStateChange);
  });
}
