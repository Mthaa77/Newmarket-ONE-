import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const region = process.env.AWS_REGION || 'af-south-1';
const bucketName = process.env.AWS_S3_BUCKET || 'newmarket-one-documents-bucket';

let s3ClientInstance: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!s3ClientInstance) {
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

    s3ClientInstance = new S3Client({
      region,
      credentials:
        accessKeyId && secretAccessKey
          ? { accessKeyId, secretAccessKey }
          : undefined, // Falls back to IAM roles / default credential chain if env credentials not explicitly set
    });
  }
  return s3ClientInstance;
}

export interface S3UploadOptions {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType: string;
  metadata?: Record<string, string>;
}

/**
  * Uploads a property document or fault image to Amazon S3.
  */
export async function uploadPropertyDocument({
  key,
  body,
  contentType,
  metadata = {},
}: S3UploadOptions): Promise<{ key: string; bucket: string; url: string }> {
  const client = getS3Client();
  const fullKey = `newmarket-one/${key}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: fullKey,
    Body: body,
    ContentType: contentType,
    Metadata: metadata,
  });

  await client.send(command);

  return {
    key: fullKey,
    bucket: bucketName,
    url: `https://${bucketName}.s3.${region}.amazonaws.com/${fullKey}`,
  };
}

/**
  * Generates a pre-signed URL for secure private document viewing.
  */
export async function getSignedDocumentUrl(key: string, expiresInSeconds = 3600): Promise<string> {
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  const signedUrl = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  return signedUrl;
}

/**
  * Lists property documents in S3 under the Newmarket One prefix.
  */
export async function listPropertyDocuments(prefix = 'newmarket-one/') {
  const client = getS3Client();
  const command = new ListObjectsV2Command({
    Bucket: bucketName,
    Prefix: prefix,
  });

  const response = await client.send(command);
  return (response.Contents ?? []).map((obj) => ({
    key: obj.Key ?? '',
    sizeBytes: obj.Size ?? 0,
    lastModified: obj.LastModified ? obj.LastModified.toISOString() : new Date().toISOString(),
  }));
}
