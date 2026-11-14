/**
 * Auto-identifier generator for MNA-IDM
 * Generates human-readable, sequential or formatted IDs according to madrassa specifications.
 */

export const generateStudentId = (year = new Date().getFullYear(), sequence = 1) => {
  const pad = String(sequence).padStart(4, '0');
  return `MNA-S-${year}-${pad}`;
};

export const generateTeacherId = (year = new Date().getFullYear(), sequence = 1) => {
  const pad = String(sequence).padStart(4, '0');
  return `MNA-T-${year}-${pad}`;
};

export const generateFamilyId = (sequence = 1) => {
  const pad = String(sequence).padStart(4, '0');
  return `MNA-FAM-${pad}`;
};

export const generateClassId = (code) => {
  return `CLS-${code.toUpperCase().replace(/\s+/g, '-')}`;
};

export const generateSubjectId = (code) => {
  return `SUB-${code.toUpperCase().replace(/\s+/g, '-')}`;
};

export const generateScheduleId = (year = new Date().getFullYear(), sequence = 1) => {
  const pad = String(sequence).padStart(4, '0');
  return `SCH-${year}-${pad}`;
};
