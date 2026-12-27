import { getDb } from '@/lib/db';
import { SLOTS, toBuffer } from '@/lib/branding';

// Public: serves the logo, favicon or share image the super admin uploaded (404 when still the default)
export async function GET(request, { params }) {
  const { slot } = await params;
  if (!Object.hasOwn(SLOTS, slot)) return new Response(null, { status: 404 });
  let image;
  try {
    const doc = await (await getDb()).collection('settings').findOne({ _id: 'branding' }, { projection: { [slot]: 1 } });
    image = doc?.[slot];
  } catch (e) { return new Response(null, { status: 404 }); }
  if (!image?.data) return new Response(null, { status: 404 });
  const versioned = new URL(request.url).searchParams.has('v'); // the address changes with every upload, so it can be cached for a year
  return new Response(toBuffer(image.data), {
    headers: {
      'Content-Type': image.type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    },
  });
}