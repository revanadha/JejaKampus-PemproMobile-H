global.fetch = jest.fn();

jest.mock('../src/config/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({
        data: { session: { access_token: 'mock-jwt-token' } },
        error: null,
      }),
    },
  },
  USE_MOCK: false,
}));

const { apiGet } = require('../src/services/apiService');
const { deleteReport, updateReport, markReportAsFound } = require('../src/services/reportService');

function mockFetchResponse(status, body, ok = null) {
  const isOk = ok !== null ? ok : status >= 200 && status < 300;
  return Promise.resolve({
    status,
    ok: isOk,
    text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('apiGet cache headers', () => {
  test('menyertakan header Cache-Control no-cache dan Pragma no-cache', async () => {
    global.fetch.mockReturnValueOnce(mockFetchResponse(200, []));

    await apiGet('reports');

    const calledOptions = global.fetch.mock.calls[0][1];
    expect(calledOptions.headers['Cache-Control']).toBe('no-cache');
    expect(calledOptions.headers.Pragma).toBe('no-cache');
  });
});

describe('reportService.deleteReport', () => {
  test('mengembalikan INVALID_ID jika reportId kosong tanpa memanggil fetch', async () => {
    const result = await deleteReport('');

    expect(result.data).toBeNull();
    expect(result.status).toBe(400);
    expect(result.error.code).toBe('INVALID_ID');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('mengembalikan baris terhapus saat server merespons 200 dengan array berisi data', async () => {
    const deletedRow = { id: 'rep-1', title: 'Dompet Hilang' };
    global.fetch.mockReturnValueOnce(mockFetchResponse(200, [deletedRow]));

    const result = await deleteReport('rep-1');

    expect(result.error).toBeNull();
    expect(result.status).toBe(200);
    expect(result.data).toEqual(deletedRow);
    const calledUrl = global.fetch.mock.calls[0][0];
    const calledOptions = global.fetch.mock.calls[0][1];
    expect(calledUrl).toContain('id=eq.rep-1');
    expect(calledOptions.method).toBe('DELETE');
  });

  test('berhasil bersih saat server merespons 204 No Content', async () => {
    global.fetch.mockReturnValueOnce(mockFetchResponse(204, null));

    const result = await deleteReport('rep-2');

    expect(result.error).toBeNull();
    expect(result.status).toBe(204);
    expect(result.data).toBeNull();
  });

  test('mendeteksi penolakan RLS saat server merespons 200 dengan array kosong', async () => {
    global.fetch.mockReturnValueOnce(mockFetchResponse(200, []));

    const result = await deleteReport('rep-blocked');

    expect(result.data).toBeNull();
    expect(result.status).toBe(403);
    expect(result.error.code).toBe('DELETE_NOT_ALLOWED');
    expect(result.error.message).toMatch(/pemilik laporan|RLS/i);
  });

  test('mengubah error foreign key menjadi pesan yang jelas', async () => {
    global.fetch.mockReturnValueOnce(
      mockFetchResponse(
        409,
        { message: 'update or delete on table "reports" violates foreign key constraint (23503)' },
        false
      )
    );

    const result = await deleteReport('rep-fk');

    expect(result.data).toBeNull();
    expect(result.status).toBe(409);
    expect(result.error.message).toMatch(/chat\/notifikasi/i);
  });
});

describe('reportService.updateReport & markReportAsFound', () => {
  test('updateReport mengembalikan INVALID_ID jika reportId kosong tanpa memanggil fetch', async () => {
    const result = await updateReport('', { status: 'resolved' });

    expect(result.data).toBeNull();
    expect(result.status).toBe(400);
    expect(result.error.code).toBe('INVALID_ID');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('updateReport mendeteksi penolakan RLS saat server merespons 200 dengan array kosong', async () => {
    global.fetch.mockReturnValueOnce(mockFetchResponse(200, []));

    const result = await updateReport('rep-blocked', { status: 'resolved' });

    expect(result.data).toBeNull();
    expect(result.status).toBe(403);
    expect(result.error.code).toBe('UPDATE_NOT_ALLOWED');
    expect(result.error.message).toMatch(/pemilik laporan|RLS/i);
  });

  test('markReportAsFound mengirim PATCH dengan type found dan status resolved', async () => {
    const updatedRow = { id: 'rep-found', type: 'found', status: 'resolved' };
    global.fetch.mockReturnValueOnce(mockFetchResponse(200, [updatedRow]));

    const result = await markReportAsFound('rep-found');

    expect(result.error).toBeNull();
    expect(result.status).toBe(200);
    expect(result.data).toEqual(updatedRow);
    const calledUrl = global.fetch.mock.calls[0][0];
    const calledOptions = global.fetch.mock.calls[0][1];
    expect(calledUrl).toContain('id=eq.rep-found');
    expect(calledOptions.method).toBe('PATCH');
    const body = JSON.parse(calledOptions.body);
    expect(body.type).toBe('found');
    expect(body.status).toBe('resolved');
    expect(body.updated_at).toBeTruthy();
  });
});
