import 'dotenv/config';
import { createApp } from './bootstrap.js';

async function bootstrap() {
  const app = await createApp();
  await app.listen(process.env.PORT ?? 3000);
  console.log(`Server running on: ${await app.getUrl()}`);
}
await bootstrap();
