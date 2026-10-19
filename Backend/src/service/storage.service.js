import fs from 'fs';
import ImageKit, { toFile } from '@imagekit/nodejs';

const client = new ImageKit({
  privateKey: process.env['IMAGEKIT_PRIVATE_KEY'], // This is the default and can be omitted
});

export async function uploadFile(buffer , filename , folder="ai-demo")
{
    const response = await client.files.upload({
        file: await toFile(Buffer.from(buffer), 'file'),
        filename,
        folder
    });
    return response
}

