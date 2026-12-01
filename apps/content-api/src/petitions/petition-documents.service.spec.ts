import { HttpException } from '@nestjs/common';

import { PetitionDocumentsService, RESERVED_DOCUMENT_SLUGS, documentContentHash } from './petition-documents.service';

const session = { sub: 'admin-1', role: 'ADMIN' };

function errorBody(error: unknown): Record<string, unknown> {
  return (error as HttpException).getResponse() as Record<string, unknown>;
}

describe('PetitionDocumentsService', () => {
  it('reserves slugs used by the petition pages', () => {
    expect(RESERVED_DOCUMENT_SLUGS).toEqual(expect.arrayContaining(['podpisz', 'potwierdz', 'wycofaj', 'pdf']));
  });

  it('hashes title, status and content deterministically', () => {
    const version = { title: 'Projekt ustawy', statusLabel: 'wersja robocza', content: '<p>Art. 1</p>' };
    expect(documentContentHash(version)).toBe(documentContentHash({ ...version }));
    expect(documentContentHash(version)).not.toBe(documentContentHash({ ...version, statusLabel: null }));
  });

  it('rejects a reserved slug when creating a document', async () => {
    const prisma = { petition: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) } };
    const service = new PetitionDocumentsService(prisma as never);
    await expect(service.create(1, { slug: 'podpisz', title: 'X' }, session)).rejects.toThrow(HttpException);
    await service.create(1, { slug: 'podpisz', title: 'X' }, session).catch((error) => {
      expect(errorBody(error)).toMatchObject({ code: 'PETITION_VALIDATION', fields: ['slug'] });
    });
  });

  it('does not publish a version without content and PDF', async () => {
    const prisma = {
      petitionDocument: {
        findFirst: jest.fn().mockResolvedValue({
          id: 5,
          versions: [{ id: 9, version: 1, title: 'Uzasadnienie', statusLabel: null, content: '', pdfPath: null, publishedAt: null }],
        }),
      },
    };
    const service = new PetitionDocumentsService(prisma as never);
    await service.publish(1, 5, { versionId: 9 }, session).then(
      () => {
        throw new Error('expected an error');
      },
      (error) => expect(errorBody(error)).toMatchObject({ code: 'PETITION_VALIDATION', fields: ['content', 'pdf'] }),
    );
  });

  it('refuses to delete a document that was published', async () => {
    const prisma = {
      petitionDocument: {
        findFirst: jest.fn().mockResolvedValue({ id: 5, versions: [{ id: 9, publishedAt: new Date() }] }),
        delete: jest.fn(),
      },
    };
    const service = new PetitionDocumentsService(prisma as never);
    await expect(service.remove(1, 5, session)).rejects.toThrow(HttpException);
    expect(prisma.petitionDocument.delete).not.toHaveBeenCalled();
  });
});
