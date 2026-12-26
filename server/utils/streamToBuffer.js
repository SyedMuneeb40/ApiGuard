async function streamToBuffer(response) {
  const byteArray = await response.Body.transformToByteArray();
  const fileBuffer = Buffer.from(byteArray);
  return fileBuffer;
}

export default streamToBuffer;
