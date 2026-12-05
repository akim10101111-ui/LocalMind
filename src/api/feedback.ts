import {Platform} from 'react-native';

import axios from 'axios';
import DeviceInfo from 'react-native-device-info';

import {urls, SORA_API_BASE_URL} from '../config';
import {feedbackStore} from '../store';
import {
  getAppCheckToken,
  checkConnectivity,
  NetworkError,
  AppCheckError,
  ServerError,
  initializeAppCheck,
} from '../utils';

type FeedbackData = {
  useCase: string;
  featureRequests: string;
  generalFeedback: string;
  usageFrequency: string;
  appFeedbackId: string;
};

export type ContentReportData = {
  category: string;
  description: string;
  reportedContent: string;
  messageId?: string;
  appFeedbackId: string;
  isContentReport: true;
};

export type ModelLoadErrorReportData = {
  reportType: 'model-load-error';
  version: 1; // Schema version for future compatibility
  appFeedbackId: string;
  // Error details
  errorMessage: string;
  // Model info (user can opt out)
  modelInfo?: {
    name?: string;
    id?: string;
    url?: string;
    size?: number;
  };
  // Context init parameters - passed as-is from llama.rn ContextParams
  contextParams?: Record<string, unknown>;
  // Device info (user can opt out)
  deviceInfo?: {
    model?: string;
    systemName?: string;
    systemVersion?: string;
    totalMemory?: number;
    cpuArch?: string[];
    isEmulator?: boolean;
  };
  // User feedback
  additionalInfo?: string;
};

/**
 * Sends content reports to SoRa's API gateway. The Android APK workflow uses
 * a CI-only Firebase project and cannot mint a real App Check token, so
 * content reporting must be protected by the SoRa server itself.
 */
export async function submitContentReport(
  reportData: Omit<ContentReportData, 'appFeedbackId'>,
): Promise<{message: string}> {
  const allowedCategories = new Set([
    'hate',
    'sexual',
    'selfHarm',
    'violence',
    'other',
  ]);
  const category = reportData.category.trim();
  const reportedContent = reportData.reportedContent.trim().slice(0, 6000);
  const description = reportData.description.trim().slice(0, 2000);
  const messageId = reportData.messageId?.trim().slice(0, 128);

  if (!allowedCategories.has(category) || !reportedContent) {
    throw new ServerError(
      'A valid category and assistant message are required.',
    );
  }

  const isConnected = await checkConnectivity();
  if (!isConnected) {
    throw new NetworkError(
      'No internet connection. Please connect to the internet and try again.',
    );
  }

  try {
    const response = await axios.post(
      `${SORA_API_BASE_URL}/v1/reports`,
      {
        category,
        description,
        reportedContent,
        messageId: messageId || undefined,
        isContentReport: true,
        appFeedbackId: feedbackStore.feedbackId,
        appVersion: DeviceInfo.getVersion(),
        appBuild: DeviceInfo.getBuildNumber(),
        platform: Platform.OS,
      },
      {
        headers: {'Content-Type': 'application/json'},
        timeout: 15000,
      },
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (!error.response) {
        throw new NetworkError(
          'Network error. Please check your internet connection and try again.',
        );
      }
      const status = error.response.status;
      if (status === 401 || status === 403 || status === 429) {
        throw new ServerError(
          status === 429
            ? 'Too many reports. Please try again later.'
            : 'The report could not be verified by SoRa.',
        );
      }
      if (status >= 500) {
        throw new ServerError(
          'SoRa reporting is temporarily unavailable. Please try again later.',
        );
      }
      throw new ServerError(
        error.response.data?.message || `Report rejected (HTTP ${status}).`,
      );
    }
    throw error;
  }
}

/**
 * Submits feedback data to the server with App Check verification
 */
export async function submitFeedback(
  feedbackData: Omit<FeedbackData, 'appFeedbackId'>,
): Promise<{message: string}> {
  try {
    // Check network connectivity first
    const isConnected = await checkConnectivity();
    if (!isConnected) {
      throw new NetworkError(
        'No internet connection. Please connect to the internet and try again.',
      );
    }

    const storeName =
      Platform.OS === 'android' ? 'Google Play Store' : 'Apple App Store';
    let errMessage = `App verification failed. Feedback submission is only available for official builds from ${storeName}.`;

    // Get App Check token
    let appCheckToken: string | null = null;
    try {
      await initializeAppCheck();
      appCheckToken = await getAppCheckToken();
    } catch (error) {
      console.error('App Check error:', error);
      throw new AppCheckError(errMessage);
    }

    if (!appCheckToken) {
      throw new AppCheckError(errMessage);
    }

    try {
      const response = await axios.post(
        urls.feedbackSubmit(),
        {
          ...feedbackData,
          appFeedbackId: feedbackStore.feedbackId,
          appVersion: DeviceInfo.getVersion(),
          appBuild: DeviceInfo.getBuildNumber(),
        },
        {
          headers: {
            'X-Firebase-AppCheck': appCheckToken,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (!error.response) {
          throw new NetworkError(
            'Network error. Please check your internet connection and try again.',
          );
        }

        const status = error.response.status;
        if (status === 401 || status === 403) {
          throw new AppCheckError(
            'App verification failed. This could be due to an unofficial app installation.',
          );
        } else if (status >= 500) {
          throw new ServerError(
            'Our servers are experiencing issues. Please try again later.',
          );
        } else {
          throw new ServerError(
            `Server error: ${error.response.data?.message || 'Unknown error'}`,
          );
        }
      }
      throw error;
    }
  } catch (error) {
    console.error('Error submitting feedback:', error);

    if (
      error instanceof NetworkError ||
      error instanceof AppCheckError ||
      error instanceof ServerError
    ) {
      throw error;
    }

    throw new Error(
      error instanceof Error
        ? `Failed to submit feedback: ${error.message}`
        : 'An unexpected error occurred',
    );
  }
}

/**
 * Submits model load error report to the server with App Check verification
 */
export async function submitModelLoadErrorReport(
  reportData: Omit<ModelLoadErrorReportData, 'appFeedbackId'>,
): Promise<{message: string}> {
  try {
    // Check network connectivity first
    const isConnected = await checkConnectivity();
    if (!isConnected) {
      throw new NetworkError(
        'No internet connection. Please connect to the internet and try again.',
      );
    }

    const storeName =
      Platform.OS === 'android' ? 'Google Play Store' : 'Apple App Store';
    const errMessage = `App verification failed. Error reporting is only available for official builds from ${storeName}.`;

    // Get App Check token
    let appCheckToken: string | null = null;
    try {
      await initializeAppCheck();
      appCheckToken = await getAppCheckToken();
    } catch (error) {
      console.error('App Check error:', error);
      throw new AppCheckError(errMessage);
    }

    if (!appCheckToken) {
      throw new AppCheckError(errMessage);
    }

    try {
      const response = await axios.post(
        urls.feedbackSubmit(),
        {
          ...reportData,
          appFeedbackId: feedbackStore.feedbackId,
          appVersion: DeviceInfo.getVersion(),
          appBuild: DeviceInfo.getBuildNumber(),
        },
        {
          headers: {
            'X-Firebase-AppCheck': appCheckToken,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (!error.response) {
          throw new NetworkError(
            'Network error. Please check your internet connection and try again.',
          );
        }

        const status = error.response.status;
        if (status === 401 || status === 403) {
          throw new AppCheckError(
            'App verification failed. This could be due to an unofficial app installation.',
          );
        } else if (status >= 500) {
          throw new ServerError(
            'Our servers are experiencing issues. Please try again later.',
          );
        } else {
          throw new ServerError(
            `Server error: ${error.response.data?.message || 'Unknown error'}`,
          );
        }
      }
      throw error;
    }
  } catch (error) {
    console.error('Model load error report submission error:', error);
    throw error;
  }
}
