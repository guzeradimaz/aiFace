const KIE_API_KEY = '00d76d0a98041a0879a480ae380ad06a';
const KIE_API_BASE_URL = 'https://api.kie.ai/api/v1';
const KIE_UPLOAD_ENDPOINT = 'https://kieai.redpandaai.co/api/file-base64-upload';

// Models
const MODELS = {
  TEXT_TO_IMAGE: 'google/nano-banana',
  IMAGE_TO_IMAGE: 'google/nano-banana-edit',
} as const;

// Task states
type TaskState = 'waiting' | 'queuing' | 'generating' | 'success' | 'fail';

// API Response types
interface CreateTaskResponse {
  code: number;
  msg: string;
  data: {
    taskId: string;
  };
}

interface TaskStatusResponse {
  code: number;
  message: string;
  data: {
    taskId: string;
    model: string;
    state: TaskState;
    param: string;
    resultJson: string;
    failCode: string;
    failMsg: string;
    completeTime: number;
    createTime: number;
    updateTime: number;
  };
}

interface GenerationResult {
  success: boolean;
  imageUrl?: string;
  error?: string;
  taskId?: string;
}

// Input parameters
export interface TextToImageParams {
  prompt: string;
  aspectRatio?: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9';
  outputFormat?: 'png' | 'jpg';
}

export interface ImageToImageParams {
  prompt: string;
  imageBase64: string | string[]; // Base64 encoded image(s) - single or array
  aspectRatio?: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9';
  outputFormat?: 'png' | 'jpg';
}

class KieAIService {
  private static instance: KieAIService;

  private constructor() {}

  static getInstance(): KieAIService {
    if (!KieAIService.instance) {
      KieAIService.instance = new KieAIService();
    }
    return KieAIService.instance;
  }

  // Create task for text-to-image generation
  async createTextToImageTask(params: TextToImageParams): Promise<string> {
    try {
      const response = await fetch(`${KIE_API_BASE_URL}/jobs/createTask`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${KIE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: MODELS.TEXT_TO_IMAGE,
          input: {
            prompt: params.prompt,
            image_size: params.aspectRatio || '1:1',
            output_format: params.outputFormat || 'png',
          },
        }),
      });

      const data: CreateTaskResponse = await response.json();

      console.log('KieAI createTask response:', JSON.stringify(data, null, 2));

      if (data.code !== 200) {
        throw new Error(data.msg || 'Failed to create task');
      }

      return data.data.taskId;
    } catch (error) {
      console.error('KieAI createTextToImageTask error:', error);
      throw error;
    }
  }

  // Upload base64 image and get URL
  async uploadBase64ToUrl(base64Data: string): Promise<string> {
    try {
      console.log('Uploading image to get URL...');

      const response = await fetch(KIE_UPLOAD_ENDPOINT, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${KIE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Data: `data:image/png;base64,${base64Data}`,
          uploadPath: 'images',
          fileName: `photo_${Date.now()}.png`,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Upload failed: ${response.status} ${text}`);
      }

      const responseJson = await response.json();
      console.log('Upload response:', JSON.stringify(responseJson, null, 2));

      const url = responseJson?.data?.downloadUrl;
      if (!url) {
        throw new Error('Upload response missing downloadUrl');
      }

      console.log('Image uploaded, URL:', url);
      return url as string;
    } catch (error) {
      console.error('KieAI uploadBase64ToUrl error:', error);
      throw error;
    }
  }

  // Create task for image-to-image editing (tattoo overlay)
  async createImageToImageTask(params: ImageToImageParams): Promise<string> {
    try {
      // Handle single or multiple images
      const imageBase64Array = Array.isArray(params.imageBase64)
        ? params.imageBase64
        : [params.imageBase64];

      // Upload all images and get URLs
      console.log(`Uploading ${imageBase64Array.length} image(s)...`);
      const imageUrls = await Promise.all(
        imageBase64Array.map(base64 => this.uploadBase64ToUrl(base64))
      );
      console.log('All images uploaded:', imageUrls);

      const response = await fetch(`${KIE_API_BASE_URL}/jobs/createTask`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${KIE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: MODELS.IMAGE_TO_IMAGE,
          input: {
            prompt: params.prompt,
            image_urls: imageUrls,
            image_size: params.aspectRatio || '1:1',
            output_format: params.outputFormat || 'png',
          },
        }),
      });

      const data: CreateTaskResponse = await response.json();

      console.log('KieAI createImageToImageTask response:', JSON.stringify(data, null, 2));

      if (data.code !== 200) {
        throw new Error(data.msg || 'Failed to create task');
      }

      return data.data.taskId;
    } catch (error) {
      console.error('KieAI createImageToImageTask error:', error);
      throw error;
    }
  }

  // Check task status
  async getTaskStatus(taskId: string): Promise<TaskStatusResponse['data']> {
    try {
      const response = await fetch(
        `${KIE_API_BASE_URL}/jobs/recordInfo?taskId=${taskId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${KIE_API_KEY}`,
          },
        }
      );

      const data: TaskStatusResponse = await response.json();

      console.log('KieAI getTaskStatus response:', JSON.stringify(data, null, 2));

      if (data.code !== 200) {
        throw new Error(data.message || 'Failed to get task status');
      }

      return data.data;
    } catch (error) {
      console.error('KieAI getTaskStatus error:', error);
      throw error;
    }
  }

  // Poll for task completion
  async waitForCompletion(
    taskId: string,
    onProgress?: (state: TaskState) => void,
    maxAttempts: number = 60,
    intervalMs: number = 2000
  ): Promise<GenerationResult> {
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const status = await this.getTaskStatus(taskId);

        if (onProgress) {
          onProgress(status.state);
        }

        if (status.state === 'success') {
          // Parse result JSON to get image URL
          const resultData = JSON.parse(status.resultJson || '{}');
          const imageUrl = resultData.resultUrls?.[0];

          if (!imageUrl) {
            return {
              success: false,
              error: 'No image URL in response',
              taskId,
            };
          }

          return {
            success: true,
            imageUrl,
            taskId,
          };
        }

        if (status.state === 'fail') {
          return {
            success: false,
            error: status.failMsg || 'Generation failed',
            taskId,
          };
        }

        // Still processing, wait and retry
        await new Promise<void>(resolve => setTimeout(resolve, intervalMs));
        attempts++;
      } catch (error) {
        console.error('KieAI waitForCompletion error:', error);
        attempts++;
        await new Promise<void>(resolve => setTimeout(resolve, intervalMs));
      }
    }

    return {
      success: false,
      error: 'Generation timed out',
      taskId,
    };
  }

  // High-level method: Edit face/body with AI using image + prompt
  async editPhoto(
    params: ImageToImageParams,
    onProgress?: (state: TaskState) => void
  ): Promise<GenerationResult> {
    try {
      console.log('Starting AI photo edit with params:', params.prompt);

      const taskId = await this.createImageToImageTask(params);
      console.log('Task created:', taskId);

      const result = await this.waitForCompletion(taskId, onProgress);
      console.log('Edit result:', result);

      return result;
    } catch (error: any) {
      console.error('editPhoto error:', error);
      return {
        success: false,
        error: error.message || 'Unknown error',
      };
    }
  }

  // High-level method: Generate image from text prompt
  async generateFromText(
    params: TextToImageParams,
    onProgress?: (state: TaskState) => void
  ): Promise<GenerationResult> {
    try {
      console.log('Starting text-to-image generation:', params.prompt);

      const taskId = await this.createTextToImageTask(params);
      console.log('Task created:', taskId);

      const result = await this.waitForCompletion(taskId, onProgress);
      console.log('Generation result:', result);

      return result;
    } catch (error: any) {
      console.error('generateFromText error:', error);
      return {
        success: false,
        error: error.message || 'Unknown error',
      };
    }
  }
}

export const kieAIService = KieAIService.getInstance();
export default kieAIService;
