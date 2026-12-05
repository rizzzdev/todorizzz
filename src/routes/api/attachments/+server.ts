import type { RequestHandler } from './$types';
import { container } from '$lib/container';

export const GET: RequestHandler = async ({ url }) => {
  const taskId = url.searchParams.get('taskId');
  if (!taskId) {
    return new Response(JSON.stringify({ success: false, error: 'Parameter taskId wajib disertakan' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const attachmentResult = await container.attachmentService.findByTaskId(taskId);
  return new Response(JSON.stringify(attachmentResult), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  const actorId = locals.userSessionId || 'user_demo_default';
  const contentType = request.headers.get('content-type') || '';

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const taskId = (formData.get('taskId') as string) || '';
      const file = formData.get('file') as File | null;

      if (!taskId || !file) {
        return new Response(
          JSON.stringify({ success: false, error: 'taskId dan file wajib diisi' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const createdAttachment = await container.attachmentService.create(
        {
          taskId,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || 'application/octet-stream',
          fileBlob: file
        },
        actorId
      );

      return new Response(JSON.stringify(createdAttachment), {
        status: createdAttachment.success ? 201 : 400,
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      const body = await request.json();
      const jsonAttachment = await container.attachmentService.create(body, actorId);
      return new Response(JSON.stringify(jsonAttachment), {
        status: jsonAttachment.success ? 201 : 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (error: unknown) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Upload attachment gagal' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
