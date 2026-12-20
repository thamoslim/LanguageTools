
// ======================================
// INTERMATCH - CONEXÃO COM SUPABASE
// ======================================

const SUPABASE_URL = "https://csvpcozttasfnnbiielw.supabase.co";

const SUPABASE_KEY = "sb_publishable_CcVS0wdon7DkxhwMrp1BcA_OySJTT_u";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
