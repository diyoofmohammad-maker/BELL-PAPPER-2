import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://desacwrfvxexqeagxiaw.supabase.co'
const supabaseKey = 'sb_publishable_o_fo4TiK8BgtvcTfdtQEsA_zsgR911Z'

export const supabase = createClient(supabaseUrl, supabaseKey)
