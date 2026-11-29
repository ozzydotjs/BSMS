import test from 'node:test';
import assert from 'node:assert/strict';
import { getCertificateContent } from './certificates';

test('getCertificateContent returns specific legal text for Indigency, Residency, and Clearance', () => {
  const indigency = getCertificateContent('Certificate of Indigency', 'Juan Dela Cruz');
  assert.match(indigency.primaryParagraph, /indigent family/i);
  assert.match(indigency.purposeParagraph, /Certificate of Indigency/i);

  const residency = getCertificateContent('Certificate of Residency', 'Maria Santos');
  assert.match(residency.primaryParagraph, /permanent resident/i);
  assert.match(residency.purposeParagraph, /Certificate of Residency/i);

  const clearance = getCertificateContent('Barangay Clearance', 'Pedro Reyes');
  assert.match(clearance.primaryParagraph, /good moral character/i);
  assert.match(clearance.purposeParagraph, /Barangay Clearance/i);
});
