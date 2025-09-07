/**
 * Pinata IPFS integration for storing generated quotes and documents
 * Provides decentralized storage for tamper-proof quote documents
 */

export interface PinataUploadResponse {
  IpfsHash: string;
  PinSize: number;
  Timestamp: string;
}

export interface PinataFileOptions {
  cidVersion?: 0 | 1;
  wrapWithDirectory?: boolean;
  customPinPolicy?: {
    regions: Array<{
      id: string;
      desiredReplicationCount: number;
    }>;
  };
}

export interface PinataMetadata {
  name?: string;
  keyvalues?: Record<string, string | number>;
}

/**
 * Uploads a file to IPFS via Pinata
 */
export async function uploadFileToPinata(
  file: File,
  options?: PinataFileOptions,
  metadata?: PinataMetadata
): Promise<PinataUploadResponse> {
  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    throw new Error('PINATA_JWT environment variable is not set');
  }

  const formData = new FormData();
  formData.append('file', file);

  if (metadata) {
    formData.append('pinataMetadata', JSON.stringify(metadata));
  }

  if (options) {
    formData.append('pinataOptions', JSON.stringify(options));
  }

  try {
    const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwt}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata upload failed: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error uploading to Pinata:', error);
    throw error;
  }
}

/**
 * Uploads JSON data to IPFS via Pinata
 */
export async function uploadJSONToPinata(
  jsonData: any,
  options?: PinataFileOptions,
  metadata?: PinataMetadata
): Promise<PinataUploadResponse> {
  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    throw new Error('PINATA_JWT environment variable is not set');
  }

  const requestBody: any = {
    pinataContent: jsonData,
  };

  if (metadata) {
    requestBody.pinataMetadata = metadata;
  }

  if (options) {
    requestBody.pinataOptions = options;
  }

  try {
    const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwt}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata JSON upload failed: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error uploading JSON to Pinata:', error);
    throw error;
  }
}

/**
 * Retrieves file from IPFS via Pinata gateway
 */
export function getIPFSUrl(hash: string, gateway?: string): string {
  const defaultGateway = 'https://gateway.pinata.cloud';
  const selectedGateway = gateway || defaultGateway;
  return `${selectedGateway}/ipfs/${hash}`;
}

/**
 * Unpins a file from Pinata (removes from IPFS)
 */
export async function unpinFromPinata(hash: string): Promise<void> {
  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    throw new Error('PINATA_JWT environment variable is not set');
  }

  try {
    const response = await fetch(`https://api.pinata.cloud/pinning/unpin/${hash}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${jwt}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata unpin failed: ${response.status} ${errorText}`);
    }
  } catch (error) {
    console.error('Error unpinning from Pinata:', error);
    throw error;
  }
}

/**
 * Lists pinned files from Pinata
 */
export async function listPinnedFiles(
  status?: 'pinned' | 'unpinned',
  limit?: number,
  offset?: number
): Promise<any> {
  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    throw new Error('PINATA_JWT environment variable is not set');
  }

  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (limit) params.append('pageLimit', limit.toString());
  if (offset) params.append('pageOffset', offset.toString());

  try {
    const response = await fetch(`https://api.pinata.cloud/data/pinList?${params}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${jwt}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata list failed: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error listing pinned files:', error);
    throw error;
  }
}

/**
 * Tests Pinata connection and authentication
 */
export async function testPinataConnection(): Promise<boolean> {
  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    console.error('PINATA_JWT environment variable is not set');
    return false;
  }

  try {
    const response = await fetch('https://api.pinata.cloud/data/testAuthentication', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${jwt}`,
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Error testing Pinata connection:', error);
    return false;
  }
}

/**
 * Uploads a quote document to IPFS with metadata
 */
export async function uploadQuoteToIPFS(
  quoteData: any,
  projectId: string,
  quoteId: string
): Promise<PinataUploadResponse> {
  const metadata: PinataMetadata = {
    name: `PhotoQuote-${quoteId}`,
    keyvalues: {
      projectId,
      quoteId,
      type: 'quote',
      timestamp: Date.now(),
    },
  };

  const options: PinataFileOptions = {
    cidVersion: 1,
    wrapWithDirectory: false,
  };

  return uploadJSONToPinata(quoteData, options, metadata);
}

/**
 * Uploads a PDF quote to IPFS
 */
export async function uploadQuotePDFToIPFS(
  pdfFile: File,
  projectId: string,
  quoteId: string
): Promise<PinataUploadResponse> {
  const metadata: PinataMetadata = {
    name: `PhotoQuote-PDF-${quoteId}`,
    keyvalues: {
      projectId,
      quoteId,
      type: 'quote-pdf',
      timestamp: Date.now(),
    },
  };

  const options: PinataFileOptions = {
    cidVersion: 1,
    wrapWithDirectory: false,
  };

  return uploadFileToPinata(pdfFile, options, metadata);
}
