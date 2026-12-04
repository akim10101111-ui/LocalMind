import axios from 'axios';
import {Platform} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {submitFeedback, submitContentReport} from '../feedback';
import * as utils from '../../utils';
import {urls, SORA_API_BASE_URL} from '../../config';

// Mock dependencies
jest.mock('axios');
jest.mock('react-native-device-info');
jest.mock('../../utils', () => {
  const originalModule = jest.requireActual('../../utils');
  return {
    ...originalModule,
    checkConnectivity: jest.fn(),
    getAppCheckToken: jest.fn(),
    initializeAppCheck: jest.fn(),
    NetworkError: class NetworkError extends Error {
      constructor(message) {
        super(message);
        this.name = 'NetworkError';
      }
    },
    AppCheckError: class AppCheckError extends Error {
      constructor(message) {
        super(message);
        this.name = 'AppCheckError';
      }
    },
    ServerError: class ServerError extends Error {
      constructor(message) {
        super(message);
        this.name = 'ServerError';
      }
    },
  };
});
jest.mock('../../store', () => ({
  feedbackStore: {
    feedbackId: 'mock-feedback-id',
  },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedUtils = utils as jest.Mocked<typeof utils>;
const mockedDeviceInfo = DeviceInfo as jest.Mocked<typeof DeviceInfo>;

describe('submitFeedback', () => {
  const mockFeedbackData = {
    useCase: 'Test use case',
    featureRequests: 'Test feature request',
    generalFeedback: 'Test feedback',
    usageFrequency: 'daily',
  };

  const mockAppCheckToken = 'mock-app-check-token';
  const mockResponse = {
    data: {
      message: 'Feedback submitted successfully',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mocks for success case
    Platform.OS = 'ios';
    mockedUtils.checkConnectivity.mockResolvedValue(true);
    mockedUtils.getAppCheckToken.mockResolvedValue(mockAppCheckToken);
    mockedDeviceInfo.getVersion.mockReturnValue('1.0.0');
    mockedDeviceInfo.getBuildNumber.mockReturnValue('100');
    mockedAxios.post.mockResolvedValue(mockResponse);
    mockedAxios.isAxiosError.mockReturnValue(true);
  });

  it('should successfully submit feedback', async () => {
    const result = await submitFeedback(mockFeedbackData);

    // Verify connectivity check
    expect(mockedUtils.checkConnectivity).toHaveBeenCalled();

    // Verify AppCheck initialization and token retrieval
    expect(mockedUtils.initializeAppCheck).toHaveBeenCalled();
    expect(mockedUtils.getAppCheckToken).toHaveBeenCalled();

    // Verify API call
    expect(mockedAxios.post).toHaveBeenCalledWith(
      urls.feedbackSubmit(),
      {
        ...mockFeedbackData,
        appFeedbackId: 'mock-feedback-id',
        appVersion: '1.0.0',
        appBuild: '100',
      },
      {
        headers: {
          'X-Firebase-AppCheck': mockAppCheckToken,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      },
    );

    // Verify response
    expect(result).toEqual({
      message: 'Feedback submitted successfully',
    });
  });

  it('should throw NetworkError when there is no internet connection', async () => {
    mockedUtils.checkConnectivity.mockResolvedValue(false);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.NetworkError,
    );

    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('should throw AppCheckError when AppCheck token is not available', async () => {
    mockedUtils.getAppCheckToken.mockResolvedValue('');

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.AppCheckError,
    );

    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('should throw NetworkError on axios network error', async () => {
    const error = {
      isAxiosError: true,
      response: undefined,
    };
    mockedAxios.post.mockRejectedValue(error);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.NetworkError,
    );
  });

  it('should throw AppCheckError on 401/403 responses', async () => {
    const unauthorizedError = {
      isAxiosError: true,
      response: {
        status: 401,
        data: {},
      },
    };
    mockedAxios.post.mockRejectedValue(unauthorizedError);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.AppCheckError,
    );

    // Test 403 error
    const forbiddenError = {
      isAxiosError: true,
      response: {
        status: 403,
        data: {},
      },
    };
    mockedAxios.post.mockRejectedValue(forbiddenError);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.AppCheckError,
    );
  });

  it('should throw ServerError on 500+ responses', async () => {
    const serverError = {
      isAxiosError: true,
      response: {
        status: 500,
        data: {
          message: 'Internal Server Error',
        },
      },
    };
    mockedAxios.post.mockRejectedValue(serverError);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.ServerError,
    );
  });

  it('should throw ServerError with error message from server if available', async () => {
    const serverError = {
      isAxiosError: true,
      response: {
        status: 400,
        data: {
          message: 'Invalid feedback data',
        },
      },
    };
    mockedAxios.post.mockRejectedValue(serverError);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.ServerError,
    );
  });

  it('should handle AppCheck initialization errors', async () => {
    mockedUtils.initializeAppCheck.mockImplementation(() => {
      throw new Error('AppCheck init error');
    });

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.AppCheckError,
    );
  });

  it('should propagate unknown errors', async () => {
    const unknownError = new Error('Unknown error');
    mockedAxios.post.mockRejectedValue(unknownError);
    mockedAxios.isAxiosError.mockReturnValue(false);

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrow(
      'App verification failed. Feedback submission is only available for official builds from Apple App Store.',
    );
  });

  it('should handle different platform messages', async () => {
    Platform.OS = 'android';
    mockedUtils.getAppCheckToken.mockResolvedValue('');

    await expect(submitFeedback(mockFeedbackData)).rejects.toThrowError(
      utils.AppCheckError,
    );
  });
});

describe('submitContentReport', () => {
  const mockReportData = {
    category: 'other',
    description: 'The answer contains an incorrect instruction.',
    reportedContent: 'The selected SoRa reply.',
    messageId: 'message-123',
    isContentReport: true as const,
  };

  const mockResponse = {
    data: {message: 'Content report submitted successfully'},
  };

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    mockedUtils.checkConnectivity.mockResolvedValue(true);
    mockedDeviceInfo.getVersion.mockReturnValue('1.0.0');
    mockedDeviceInfo.getBuildNumber.mockReturnValue('166');
    mockedAxios.post.mockResolvedValue(mockResponse);
    mockedAxios.isAxiosError.mockReturnValue(true);
  });

  it('sends the selected assistant reply to the SoRa reports endpoint without model fields or Firebase App Check', async () => {
    const result = await submitContentReport(mockReportData);

    expect(mockedUtils.checkConnectivity).toHaveBeenCalled();
    expect(mockedUtils.initializeAppCheck).not.toHaveBeenCalled();
    expect(mockedUtils.getAppCheckToken).not.toHaveBeenCalled();
    expect(mockedAxios.post).toHaveBeenCalledWith(
      `${SORA_API_BASE_URL}/v1/reports`,
      {
        ...mockReportData,
        appFeedbackId: 'mock-feedback-id',
        appVersion: '1.0.0',
        appBuild: '166',
        platform: 'android',
      },
      {
        headers: {'Content-Type': 'application/json'},
        timeout: 15000,
      },
    );
    expect(result).toEqual(mockResponse.data);
  });

  it('rejects unsupported report categories before making a network request', async () => {
    await expect(
      submitContentReport({...mockReportData, category: 'unknown-category'}),
    ).rejects.toThrow('A valid category and assistant message are required.');
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('rejects an empty assistant message before making a network request', async () => {
    await expect(
      submitContentReport({...mockReportData, reportedContent: '   '}),
    ).rejects.toThrow('A valid category and assistant message are required.');
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('trims and bounds report fields before sending them to the server', async () => {
    await submitContentReport({
      ...mockReportData,
      description: `  ${'d'.repeat(2200)}  `,
      reportedContent: `  ${'c'.repeat(6200)}  `,
      messageId: `  ${'m'.repeat(140)}  `,
    });

    const payload = mockedAxios.post.mock.calls[0]?.[1] as {
      description: string;
      reportedContent: string;
      messageId: string;
    };
    expect(payload.description).toHaveLength(2000);
    expect(payload.reportedContent).toHaveLength(6000);
    expect(payload.messageId).toHaveLength(128);
  });

  it('does not send a report when the device is offline', async () => {
    mockedUtils.checkConnectivity.mockResolvedValue(false);
    await expect(submitContentReport(mockReportData)).rejects.toThrow(
      utils.NetworkError,
    );
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('maps a network failure to NetworkError', async () => {
    mockedAxios.post.mockRejectedValue({
      isAxiosError: true,
      response: undefined,
    });
    await expect(submitContentReport(mockReportData)).rejects.toThrow(
      utils.NetworkError,
    );
  });

  it.each([401, 403, 429])(
    'reports a server-side verification or rate-limit response (%s)',
    async status => {
      mockedAxios.post.mockRejectedValue({
        isAxiosError: true,
        response: {status, data: {}},
      });
      await expect(submitContentReport(mockReportData)).rejects.toThrow(
        utils.ServerError,
      );
    },
  );

  it('maps a 5xx response to a server error', async () => {
    mockedAxios.post.mockRejectedValue({
      isAxiosError: true,
      response: {status: 503, data: {message: 'Unavailable'}},
    });
    await expect(submitContentReport(mockReportData)).rejects.toThrow(
      utils.ServerError,
    );
  });
});
