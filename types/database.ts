// Hand-written types matching supabase/migrations/*.sql.
// Regenerate with `supabase gen types typescript --linked` once the project
// is linked, if the schema drifts from this file.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RankRequirements = {
  modules?: number[];
  contracts?: number;
  specialty_courses?: number;
  leadership_course?: string;
  requires_vote?: boolean;
  previous_rank_abbr?: string;
  note?: string;
  attendance_days?: number;
  mission_days?: number;
};

export type Rank = {
  id: string;
  name: string;
  abbreviation: string;
  weekly_wage: number;
  bonus_multiplier: number;
  description: string | null;
  promotion_requirement: string | null;
  requirements_json: RankRequirements | null;
  sort_order: number;
  created_at: string;
};

export type WeaponRental = {
  id: string;
  profile_id: string;
  lent_by_id: string;
  item_name: string;
  item_category: string;
  notes: string | null;
  rented_at: string;
  expires_at: string;
  returned_at: string | null;
  rental_fee: number;
  status: "active" | "returned" | "expired";
};

export type Profile = {
  id: string;
  callsign: string;
  squad: string | null;
  rank_id: string | null;
  is_command_staff: boolean;
  is_instructor: boolean;
  approved: boolean;
  join_date: string;
  avatar_url: string | null;
  bio: string | null;
  discord_username: string | null;
  onboarded: boolean;
  cached_balance: number;
  last_seen_at: string | null;
  login_streak: number;
  last_login_date: string | null;
  created_at: string;
};

export type LicenseKey = "ropa" | "accesorios" | "accesorios_ropa";

export type CatalogItem = {
  id: string;
  category: string;
  name: string;
  price: number;
  mag_price_standard: number | null;
  mag_price_special: number | null;
  capacity: string | null;
  stock: number;
  image_url: string | null;
  notes: string | null;
  min_rank_sort_order: number | null;
  requires_license_key: LicenseKey | null;
  subcategory: string | null;
  created_at: string;
};

export type Vehicle = {
  id: string;
  category: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
  notes: string | null;
  min_rank_sort_order: number | null;
  requires_license_key: LicenseKey | null;
  subcategory: string | null;
  created_at: string;
};

export type MarketItem = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  unit_cost: number;
  image_url: string | null;
  in_stock: boolean;
  sort_order: number;
  created_at: string;
};

export type MarketPurchase = {
  id: string;
  market_item_id: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  target_table: string | null;
  target_item_id: string | null;
  purchased_by: string | null;
  notes: string | null;
  created_at: string;
};

export type RecurringExpense = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  base_amount: number;
  scales_with: string | null;
  scale_rate: number;
  frequency: "weekly" | "monthly";
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export type InsuranceSubscription = {
  id: string;
  profile_id: string;
  expense_id: string;
  subscribed_at: string;
};

export type ExpensePayment = {
  id: string;
  expense_id: string;
  amount_paid: number;
  period_label: string;
  paid_by: string | null;
  notes: string | null;
  created_at: string;
};

export type StoreSection = {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type StoreSectionItem = {
  id: string;
  section_id: string;
  category: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
  notes: string | null;
  min_rank_sort_order: number | null;
  created_at: string;
};

export type TransactionType =
  | "Sueldo"
  | "Bono"
  | "Compra Armamento"
  | "Compra Vehiculo"
  | "Descuento"
  | "Sancion"
  | "Ajuste Manual"
  | "Venta Armamento"
  | "Venta Vehiculo";

export type Transaction = {
  id: string;
  profile_id: string;
  type: TransactionType;
  detail: string | null;
  amount: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type ContractBonusType = {
  id: string;
  label: string;
  amount: number;
  sort_order: number;
};

export type ContractRiskLevel = {
  id: string;
  level: number;
  percentage: number;
  sort_order: number;
};

export type Contract = {
  id: string;
  profile_id: string;
  contract_date: string;
  risk_level: number | null;
  bonuses: Json;
  total_amount: number;
  logged_by: string | null;
  notes: string | null;
  transaction_id: string | null;
  created_at: string;
};

export type NotificationTarget = "all" | "profile" | "squad";

export type Notification = {
  id: string;
  title: string;
  body: string | null;
  target_type: NotificationTarget;
  target_id: string | null;
  pinned: boolean;
  created_by: string | null;
  created_at: string;
};

export type NotificationRead = {
  id: string;
  notification_id: string;
  profile_id: string;
  read_at: string;
};

export type Reward = {
  id: string;
  profile_id: string;
  title: string;
  description: string | null;
  amount: number | null;
  awarded_by: string | null;
  transaction_id: string | null;
  awarded_at: string;
};

export type SanctionSeverity = "leve" | "moderada" | "grave" | "muy grave" | "extrema";

export type SanctionType = {
  id: string;
  severity: SanctionSeverity;
  label: string;
  description: string | null;
  sort_order: number;
};

export type Sanction = {
  id: string;
  profile_id: string;
  sanction_type_id: string | null;
  severity: SanctionSeverity;
  description: string | null;
  amount_deducted: number | null;
  applied_by: string | null;
  transaction_id: string | null;
  applied_at: string;
  expires_at: string | null;
  confiscated_items: { id: string; name: string }[] | null;
};

export type EventType = "entrenamiento" | "operacion" | "pago" | "otro";

export type Event = {
  id: string;
  title: string;
  description: string | null;
  event_type: EventType;
  start_at: string;
  end_at: string | null;
  start_notified_at: string | null;
  instructor_id: string | null;
  max_participants: number | null;
  requires_signup: boolean;
  discord_poll_message_id: string | null;
  created_by: string | null;
  created_at: string;
};

export type PayrollRun = {
  id: string;
  run_at: string;
  triggered_by: string | null;
  profiles_paid: number;
  total_amount: number;
  status: "success" | "error";
  notes: string | null;
};

export type InventoryItem = {
  id: string;
  profile_id: string;
  item_table: "weapons" | "equipment" | "accessories" | "vehicles";
  item_id: string;
  item_name: string;
  item_category: string | null;
  item_image_url: string | null;
  purchase_price: number;
  acquired_at: string;
  purchase_transaction_id: string | null;
};

export type RsvpResponse = "asiste" | "tal_vez" | "no_asiste";

export type EventRsvp = {
  id: string;
  event_id: string;
  profile_id: string;
  response: RsvpResponse;
  responded_at: string;
};

export type EventAttendance = {
  id: string;
  event_id: string;
  profile_id: string;
  attended: boolean;
  marked_by: string | null;
  marked_at: string;
};

export type SkillCategory = string;

export type Skill = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  sort_order: number;
  created_at: string;
};

export type SkillResult = "aprobado" | "no_aprobado" | "en_progreso";

export type EvaluationSource = "instructor" | "quiz" | "bot";

export type SkillEvaluation = {
  id: string;
  profile_id: string;
  skill_id: string;
  result: SkillResult;
  score: number | null;
  notes: string | null;
  evaluated_by: string | null;
  source: EvaluationSource;
  evaluated_at: string;
};

export type TrainingMaterial = {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  category: string | null;
  uploaded_by: string | null;
  created_at: string;
};

export type PayrollSettings = {
  id: boolean;
  attendance_threshold: number;
  attendance_gating_enabled: boolean;
  auto_run_enabled: boolean;
  updated_at: string;
  updated_by: string | null;
};

export type BuddyTeamStatus = "formando" | "en_entrenamiento" | "listo_para_ascender" | "graduado" | "disuelto";

export type BuddyTeam = {
  id: string;
  operator_a_id: string;
  operator_b_id: string;
  aspirant_id: string | null;
  status: BuddyTeamStatus;
  mando_points: number;
  formed_at: string;
  graduated_at: string | null;
  created_by: string | null;
};

export type BuddyActivity = {
  id: string;
  team_id: string;
  author_id: string | null;
  note: string;
  created_at: string;
};

export type BuddyRating = {
  id: string;
  team_id: string;
  rated_by: string | null;
  score: number;
  note: string | null;
  created_at: string;
};

export type BuddyBonus = {
  id: string;
  team_id: string;
  awarded_by: string | null;
  amount: number;
  note: string | null;
  created_at: string;
};

export type IntegrationSettings = {
  id: boolean;
  discord_webhook_url: string | null;
  notify_on_event: boolean;
  notify_on_notification: boolean;
  attendance_webhook_secret: string | null;
  updated_at: string;
  updated_by: string | null;
};

export type AdminAuditLog = {
  id: string;
  actor_id: string | null;
  action: string;
  target_profile_id: string | null;
  detail: string | null;
  created_at: string;
};

export type QuizQuestionOption = { text: string };

export type QuizDifficulty = "facil" | "media" | "dificil";

export type Quiz = {
  id: string;
  skill_id: string | null;
  title: string;
  description: string | null;
  difficulty: QuizDifficulty;
  bonus_amount: number;
  allow_retry: boolean;
  created_by: string | null;
  created_at: string;
};

export type QuizQuestion = {
  id: string;
  quiz_id: string;
  question: string;
  options: Json;
  correct_index: number;
  sort_order: number;
};

export type QuizAttempt = {
  id: string;
  quiz_id: string;
  profile_id: string;
  score: number;
  total: number;
  completed_at: string;
};

export type QuizAttemptResult = QuizAttempt & {
  passed: boolean;
  bonus_awarded: boolean;
  bonus_amount: number;
};

export type Treasury = {
  id: boolean;
  balance: number;
  weekly_income: number;
  updated_at: string;
};

export type TreasuryTransactionType =
  | "ingreso"
  | "nomina"
  | "armamento"
  | "gastos_generales"
  | "ajuste"
  | "devolucion";

export type TreasuryTransaction = {
  id: string;
  type: TreasuryTransactionType;
  amount: number;
  detail: string | null;
  created_by: string | null;
  created_at: string;
};

export type TeamOverview = {
  total_soldados_activos: number;
  nomina_semanal_total: number;
  gasto_total_armamento: number;
  gasto_total_vehiculos: number;
  proximos_eventos_count: number;
};

export type SkillCompletionStat = {
  skill_id: string;
  skill_name: string;
  category: string | null;
  sort_order: number;
  total_evaluados: number;
  total_aprobados: number;
  porcentaje_aprobado: number;
};

export type DisciplineOverview = {
  total_sanciones: number;
  total_recompensas: number;
  creditos_en_recompensas: number;
};

export type OperatorRanking = {
  profile_id: string;
  callsign: string;
  squad: string | null;
  contratos_30d: number;
  asistencias_30d: number;
  eventos_oficiales_30d: number;
};

export type QuizLeaderboardEntry = {
  profile_id: string;
  callsign: string;
  squad: string | null;
  intentos: number;
  aprobados: number;
  promedio_pct: number;
};

export type RosterEntry = {
  id: string;
  callsign: string;
  squad: string | null;
  join_date: string;
  avatar_url: string | null;
  is_command_staff: boolean;
  rank_name: string | null;
  rank_abbreviation: string | null;
  rank_sort_order: number | null;
};

type TableDef<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type ViewDef<Row> = {
  Row: Row;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      ranks: TableDef<Rank, Partial<Rank>>;
      profiles: TableDef<Profile, Partial<Profile>>;
      weapons: TableDef<CatalogItem, Partial<CatalogItem>>;
      equipment: TableDef<CatalogItem, Partial<CatalogItem>>;
      accessories: TableDef<CatalogItem, Partial<CatalogItem>>;
      vehicles: TableDef<Vehicle, Partial<Vehicle>>;
      transactions: TableDef<Transaction, Partial<Transaction>>;
      contract_bonus_types: TableDef<ContractBonusType, Partial<ContractBonusType>>;
      contract_risk_levels: TableDef<ContractRiskLevel, Partial<ContractRiskLevel>>;
      contracts: TableDef<Contract, Partial<Contract>>;
      notifications: TableDef<Notification, Partial<Notification>>;
      notification_reads: TableDef<NotificationRead, Partial<NotificationRead>>;
      rewards: TableDef<Reward, Partial<Reward>>;
      sanction_types: TableDef<SanctionType, Partial<SanctionType>>;
      sanctions: TableDef<Sanction, Partial<Sanction>>;
      events: TableDef<Event, Partial<Event>>;
      payroll_runs: TableDef<PayrollRun, Partial<PayrollRun>>;
      inventory: TableDef<InventoryItem, Partial<InventoryItem>>;
      event_rsvps: TableDef<EventRsvp, Partial<EventRsvp>>;
      event_attendance: TableDef<EventAttendance, Partial<EventAttendance>>;
      skills: TableDef<Skill, Partial<Skill>>;
      skill_evaluations: TableDef<SkillEvaluation, Partial<SkillEvaluation>>;
      training_materials: TableDef<TrainingMaterial, Partial<TrainingMaterial>>;
      payroll_settings: TableDef<PayrollSettings, Partial<PayrollSettings>>;
      admin_audit_log: TableDef<AdminAuditLog, Partial<AdminAuditLog>>;
      quizzes: TableDef<Quiz, Partial<Quiz>>;
      quiz_questions: TableDef<QuizQuestion, Partial<QuizQuestion>>;
      quiz_attempts: TableDef<QuizAttempt, Partial<QuizAttempt>>;
      treasury: TableDef<Treasury, Partial<Treasury>>;
      treasury_transactions: TableDef<TreasuryTransaction, Partial<TreasuryTransaction>>;
      integration_settings: TableDef<IntegrationSettings, Partial<IntegrationSettings>>;
      buddy_teams: TableDef<BuddyTeam, Partial<BuddyTeam>>;
      buddy_activities: TableDef<BuddyActivity, Partial<BuddyActivity>>;
      buddy_ratings: TableDef<BuddyRating, Partial<BuddyRating>>;
      buddy_bonuses: TableDef<BuddyBonus, Partial<BuddyBonus>>;
      store_sections: TableDef<StoreSection, Partial<StoreSection>>;
      store_section_items: TableDef<StoreSectionItem, Partial<StoreSectionItem>>;
      market_items: TableDef<MarketItem, Partial<MarketItem>>;
      market_purchases: TableDef<MarketPurchase, Partial<MarketPurchase>>;
      recurring_expenses: TableDef<RecurringExpense, Partial<RecurringExpense>>;
      expense_payments: TableDef<ExpensePayment, Partial<ExpensePayment>>;
    };
    Views: {
      team_overview: ViewDef<TeamOverview>;
      roster_public: ViewDef<RosterEntry>;
      skill_completion_stats: ViewDef<SkillCompletionStat>;
      discipline_overview: ViewDef<DisciplineOverview>;
      operator_rankings: ViewDef<OperatorRanking>;
      quiz_leaderboard: ViewDef<QuizLeaderboardEntry>;
    };
    Functions: {
      purchase_item: {
        Args: { p_profile_id: string; p_item_table: string; p_item_id: string };
        Returns: Transaction;
      };
      sell_item: {
        Args: { p_profile_id: string; p_inventory_id: string };
        Returns: Transaction;
      };
      run_weekly_payroll: {
        Args: { p_triggered_by: string | null };
        Returns: PayrollRun;
      };
      submit_quiz_attempt: {
        Args: { p_quiz_id: string; p_answers: number[] };
        Returns: QuizAttemptResult;
      };
      log_contract: {
        Args: {
          p_profile_ids: string[];
          p_risk_level: number | null;
          p_bonuses: Json;
          p_total_amount: number;
          p_logged_by: string;
          p_notes: string | null;
        };
        Returns: Contract[];
      };
      any_command_staff_exists: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      bootstrap_first_admin: {
        Args: Record<string, never>;
        Returns: void;
      };
    };
  };
};
