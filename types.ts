
export interface StudentRecord {
  age: number;
  study_hours: number;
  avg_grade: number;
  passed: number;
}

export interface DatasetStats {
  totalCount: number;
  avgAge: number;
  avgStudyHours: number;
  avgGrade: number;
  passRate: number;
}
