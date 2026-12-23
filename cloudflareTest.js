import { checkBucket } from "../ApiGuard/server/service/cloudflareService.js";

async function testCheckBucket() {
  try {
    const response = await checkBucket();
    console.log(response);
    console.log("R2 Bucket connected successfully!");
  } catch (error) {
    console.log("R2 Error:", error.message);
  }
}

testCheckBucket();
