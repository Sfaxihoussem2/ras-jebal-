-- Ras Jebel Digital — import immobilier
-- PostgreSQL-compatible; all imported listings start as pending_verification.
CREATE TABLE IF NOT EXISTS agencies (id TEXT PRIMARY KEY, name TEXT NOT NULL, logo TEXT, description TEXT, address TEXT, phone TEXT, email TEXT, facebook_url TEXT, website_url TEXT, created_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS properties (id TEXT PRIMARY KEY, reference TEXT UNIQUE NOT NULL, title TEXT NOT NULL, description TEXT, property_type TEXT, transaction_type TEXT CHECK (transaction_type IN ('sale','rent')), price NUMERIC, currency TEXT DEFAULT 'TND', surface NUMERIC, land_surface NUMERIC, bedrooms INTEGER, bathrooms INTEGER, address TEXT, locality TEXT, latitude NUMERIC, longitude NUMERIC, photos JSONB DEFAULT '[]'::jsonb, owner_name TEXT, owner_phone TEXT, agency_id TEXT REFERENCES agencies(id), source_type TEXT CHECK (source_type IN ('individual','agency','unknown')), status TEXT DEFAULT 'pending_verification' CHECK (status IN ('available','sold','rented','pending_verification')), published_at TIMESTAMPTZ, source_url TEXT, created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS property_sources (id TEXT PRIMARY KEY, property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE, platform TEXT, group_name TEXT, original_url TEXT NOT NULL, publication_date TIMESTAMPTZ, collected_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS property_images (id TEXT PRIMARY KEY, property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE, image_url TEXT NOT NULL, image_alt TEXT, display_order INTEGER);
CREATE INDEX IF NOT EXISTS idx_properties_locality ON properties(locality);
CREATE INDEX IF NOT EXISTS idx_properties_transaction ON properties(transaction_type);
CREATE INDEX IF NOT EXISTS idx_properties_type ON properties(property_type);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);

-- Importer les JSON via l’outil d’import de l’application ou adapter les INSERT à la base existante.
-- Ne pas exécuter ce script sur une base existante sans vérifier les noms de tables et les contraintes.
