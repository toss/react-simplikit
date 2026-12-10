export type SourceNote = {
  line: number;
  reason: string;
};

export type TransformSourceResult = {
  code: string;
  notes: SourceNote[];
};
