-- EngageLetter: Engagement Letter Generator for Accountants
-- Schema with RLS

-- Firms table
CREATE TABLE firms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  license_number TEXT,
  state TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clients table
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  entity_type TEXT DEFAULT 'individual', -- individual, llc, s-corp, c-corp, partnership, nonprofit, trust
  fiscal_year_end TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Engagement letters table
CREATE TABLE letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  service_type TEXT NOT NULL, -- tax_prep, bookkeeping, audit, review, compilation, advisory, payroll, entity_formation
  title TEXT NOT NULL,
  status TEXT DEFAULT 'draft', -- draft, sent, signed, expired
  fee_type TEXT DEFAULT 'fixed', -- fixed, hourly, retainer, value_based
  fee_amount NUMERIC,
  fee_details JSONB DEFAULT '{}',
  scope_items JSONB DEFAULT '[]', -- array of {description, included: boolean}
  exclusions JSONB DEFAULT '[]', -- array of strings
  terms JSONB DEFAULT '[]', -- array of {category, clause, risk_level, included}
  custom_notes TEXT,
  strength_score INTEGER, -- 0-100
  strength_grade TEXT, -- A-F
  generated_text TEXT,
  sent_at TIMESTAMPTZ,
  signed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE letters ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can manage own firms" ON firms FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own clients" ON clients FOR ALL USING (firm_id IN (SELECT id FROM firms WHERE user_id = auth.uid()));
CREATE POLICY "Users can manage own letters" ON letters FOR ALL USING (firm_id IN (SELECT id FROM firms WHERE user_id = auth.uid()));
