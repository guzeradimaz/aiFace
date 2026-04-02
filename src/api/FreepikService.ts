import {Config} from '../config/keys';

interface FreepikResult {
  success: boolean;
  imageBase64?: string;
  imageUrl?: string;
  error?: string;
}

class FreepikService {
  private static instance: FreepikService;

  private constructor() {}

  static getInstance(): FreepikService {
    if (!FreepikService.instance) {
      FreepikService.instance = new FreepikService();
    }
    return FreepikService.instance;
  }

  async removeBackground(imageBase64: string): Promise<FreepikResult> {
    try {
      console.log('Freepik: removing background...');

      const response = await fetch(
        `${Config.freepik.baseUrl}/ai/image/remove-background`,
        {
          method: 'POST',
          headers: {
            'x-freepik-api-key': Config.freepik.apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            image: `data:image/png;base64,${imageBase64}`,
          }),
        },
      );

      if (!response.ok) {
        const text = await response.text();
        console.error('Freepik error response:', text);
        throw new Error(`Freepik API error: ${response.status}`);
      }

      const data = await response.json();
      console.log('Freepik response keys:', Object.keys(data));

      // Freepik returns the result image as base64 or URL
      const resultBase64 = data?.data?.base64;
      const resultUrl = data?.data?.url || data?.data?.image;

      if (resultBase64) {
        return {success: true, imageBase64: resultBase64};
      } else if (resultUrl) {
        return {success: true, imageUrl: resultUrl};
      } else {
        return {success: false, error: 'No result in Freepik response'};
      }
    } catch (error: any) {
      console.error('Freepik removeBackground error:', error);
      return {success: false, error: error.message || 'Background removal failed'};
    }
  }
}

export const freepikService = FreepikService.getInstance();
export default freepikService;
