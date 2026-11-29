export interface CertificateContent {
  primaryParagraph: string;
  purposeParagraph: string;
}

export function getCertificateContent(
  documentName: string,
  residentName: string
): CertificateContent {
  const docLower = documentName.toLowerCase();

  if (docLower.includes('indigency')) {
    return {
      primaryParagraph: `THIS IS TO CERTIFY that ${residentName}, of legal age, Filipino citizen, and a bona fide resident of Barangay Sugcad, Polangui, Albay, belongs to an indigent family in this barangay whose household income is insufficient to meet basic subsistence and emergency needs.`,
      purposeParagraph: `This Certificate of Indigency is issued upon the request of the above-named resident to support their application for medical, educational, scholarship, burial, or legal assistance from concerned government and charitable institutions.`,
    };
  }

  if (docLower.includes('residency')) {
    return {
      primaryParagraph: `THIS IS TO CERTIFY that ${residentName}, of legal age, Filipino citizen, is a bona fide and permanent resident of Barangay Sugcad, Polangui, Albay, and has been continuously residing in this jurisdiction in good community standing.`,
      purposeParagraph: `This Certificate of Residency is hereby issued upon the personal request of the above-named resident for address verification, government identification, enrollment, or whatever lawful purpose it may serve.`,
    };
  }

  if (docLower.includes('business')) {
    return {
      primaryParagraph: `THIS IS TO CERTIFY that ${residentName}, of legal age, Filipino citizen, and proprietor/applicant operating within Barangay Sugcad, Polangui, Albay, has secured Barangay endorsement and interposed no objection from this office for the operation of a legitimate commercial enterprise.`,
      purposeParagraph: `This Barangay Business Clearance is issued pursuant to the Local Government Code of 1991 for municipal business permit processing, subject to strict compliance with barangay sanitation, safety, and zoning ordinances.`,
    };
  }

  if (docLower.includes('jobseeker') || docLower.includes('first time')) {
    return {
      primaryParagraph: `THIS IS TO CERTIFY that ${residentName}, Filipino citizen, and a resident of Barangay Sugcad, Polangui, Albay, is a qualified First-Time Jobseeker pursuant to Republic Act No. 11261 (First-Time Jobseekers Assistance Act) and has executed the required Oath of Undertaking.`,
      purposeParagraph: `This Barangay Certification is issued free of charge to exempt the holder from government fees and charges for pre-employment requirements in accordance with RA 11261.`,
    };
  }

  return {
    primaryParagraph: `THIS IS TO CERTIFY that ${residentName}, of legal age, Filipino citizen, and a bona fide resident of Barangay Sugcad, Polangui, Albay, is personally known to this office to be of good moral character, law-abiding, and has no pending derogatory record or unresolved complaint before the Lupong Tagapamayapa as of this date.`,
    purposeParagraph: `This ${documentName} is issued upon the request of the above-named resident for employment, local travel, bank or government transaction, and any other lawful purpose it may serve.`,
  };
}
