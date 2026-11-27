import { db } from '@/lib/db'
import { requireAuth, unauthorized, notFound, serverError } from '@/lib/api-helpers'

// Streams the stored PYQ PDF bytes. Open in a browser tab (inline) or download
// (attachment) — the browser's own PDF viewer handles rendering.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return unauthorized()
  const { id } = await params
  try {
    const pyq = await db.pYQ.findUnique({
      where: { id },
      select: { data: true, fileName: true, mimeType: true, title: true },
    })
    if (!pyq?.data) return notFound('File not found')

    const download = new URL(req.url).searchParams.get('download') === '1'
    const name = pyq.fileName || `${pyq.title.replace(/[\\/:*?"<>|]/g, '_')}.pdf`
    const asciiFallback = name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_')

    return new Response(new Uint8Array(pyq.data), {
      headers: {
        'Content-Type': pyq.mimeType || 'application/pdf',
        'Content-Length': String(pyq.data.byteLength),
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        'Cache-Control': 'private, max-age=86400',
      },
    })
  } catch (e) {
    console.error('GET pyq file', e)
    return serverError()
  }
}
