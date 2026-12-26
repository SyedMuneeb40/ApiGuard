import {
  HeadBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import r2Client from "../utils/cloudflare.js";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export async function checkBucket() {
  const command = new HeadBucketCommand({ Bucket: process.env.R2_BUCKET_NAME });
  const response = await r2Client.send(command);
  return response;
}

export async function uploadToR2(file) {
  const key = `documents/${randomUUID()}-${file.originalname}`;

  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  });

  await r2Client.send(command);
  return {
    key: key,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  };
}

export async function getFileFromR2(key) {
  const fileName = key.split("/").pop();
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${fileName}"`,
  });

  const url = await getSignedUrl(r2Client, command, { expiresIn: 3600 }); // URL expires in 1 hour
  return url;
}

export async function getFileStreamFromR2(key) {
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
  });
  const response = await r2Client.send(command);
  return response;
}

export async function deleteFileFromR2(key) {
  const command = new DeleteObjectsCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Delete: {
      Objects: [
        {
          Key: key,
        },
      ],
    },
    Quiet: true,
  });

  await r2Client.send(command);
}
