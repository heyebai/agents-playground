declare module "google-search-results-nodejs" {
  export class GoogleSearchResults {
    constructor(apiKey: string);
    json(
      params: Record<string, unknown>,
      callback: (data: unknown) => void,
      apiKey?: string | null
    ): void;
  }

  const SerpApi: {
    GoogleSearchResults: typeof GoogleSearchResults;
  };

  export default SerpApi;
}

