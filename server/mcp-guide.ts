// Wave 9: Canonical MCP Tool Grouping Guide (68 registered tools, 0 duplicates, 100% backward compatible).
// Keeps every existing AI client and contract test working while guiding AI models to pick the right tool first.

export interface McpToolGroup {
  domain: string;
  canonicalTools: string[];
  notes: string;
}

export const MCP_CANONICAL_TOOL_GUIDE: McpToolGroup[] = [
  {
    domain: 'Instructions & Memory',
    canonicalTools: ['get_ai_instructions', 'log_ai_activity', 'undo_last_ai_action'],
    notes: 'ALWAYS call get_ai_instructions FIRST on every session (RULE #0). Log every write with log_ai_activity.'
  },
  {
    domain: 'Daily Tasks & Routine (7-Day & 14-Day Cycle)',
    canonicalTools: ['get_daily_tasks', 'manage_tasks', 'complete_task', 'postpone_task', 'add_custom_task'],
    notes: 'Prefer manage_tasks for batch/other-task CRUD; keep add_custom_task for quick single additions.'
  },
  {
    domain: 'Subjects, Chapters & Personal Notes',
    canonicalTools: ['manage_subjects_and_chapters', 'manage_personal_notes', 'update_personal_note', 'search_study_data'],
    notes: 'Use search_study_data before asking the user to repeat existing records.'
  },
  {
    domain: 'Official Clock (5 Tabs) & Study Alerts',
    canonicalTools: [
      'manage_clock_alarms',
      'manage_clock_reminders',
      'manage_clock_timers',
      'manage_clock_stopwatch',
      'manage_clock_settings',
      'manage_classmate_reminders'
    ],
    notes: 'Reminders ring ONCE; Alarms loop like a phone alarm. Never confuse Official Clock with Study Alerts.'
  },
  {
    domain: 'Dual-Sector Career (Govt vs Private Strictly Isolated)',
    canonicalTools: [
      'separate_govt_private_recruitments',
      'add_upcoming_exam_form',
      'manage_exams_and_ai_updates',
      'manage_selected_rejected_recruitments',
      'add_private_job',
      'manage_private_jobs',
      'check_job_aggregator_urls'
    ],
    notes: 'Run separate_govt_private_recruitments(action="fix") first if sectors look mixed. Salary/CTC mandatory.'
  },
  {
    domain: 'URLs, Folders & Cloud Sync',
    canonicalTools: ['manage_urls_and_folders', 'manage_bookmark_integrity', 'update_settings', 'system_self_heal_and_repair', 'request_app_sync'],
    notes: 'All writes auto-sync to PC PWA & Android APK.'
  }
];

export const MCP_CANONICAL_GUIDE_SUMMARY =
  'TOOL GROUPS (68 active, 0 duplicates, 34 read-only / 34 write): ' +
  MCP_CANONICAL_TOOL_GUIDE.map((g) => `${g.domain}: [${g.canonicalTools.join(', ')}]`).join(' | ');
