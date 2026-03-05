export interface Task {
  id: number;
  name: string;
  is_default: boolean;
}

export interface DailyLog {
  task_id: number;
  name: string;
  status: number;
}

export interface Quote {
  id: number;
  text: string;
  author: string;
  category: string;
}

export interface DayStat {
  day_number: number;
  completed: number;
}
