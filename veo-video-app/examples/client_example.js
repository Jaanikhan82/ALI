import 'dotenv/config';
import axios from 'axios';

const OPENROUTER_KEY = process.env.OPENROUTER_KEY;
const VEO_API_KEY = process.env.VEO_API_KEY;

async function listOpenRouterModels() {
  if (!OPENROUTER_KEY) return console.log('Set OPENROUTER_KEY in .env');
  try {
    const res = await axios.get('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${OPENROUTER_KEY}` }
    });
    console.log('OpenRouter models:', res.data);
  } catch (err) {
    console.error('OpenRouter error:', err.response?.data || err.message);
  }
}

async function generateLocal(prompt) {
  if (!VEO_API_KEY) console.log('Warning: VEO_API_KEY not set — local server will proxy to Veo.');
  try {
    const res = await axios.post('http://localhost:4000/generate', { prompt });
    console.log('Generate response:', res.data);
  } catch (err) {
    console.error('Generate error:', err.response?.data || err.message);
  }
}

async function main() {
  await listOpenRouterModels();
  // Uncomment to test local generate (ensure server is running and VEO_API_KEY set):
  // await generateLocal('A 10-second animation of a sunrise over snowy mountains');
}

main();
