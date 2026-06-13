import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://wcakirdefrvniauoqphw.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjYWtpcmRlZnJ2bmlhdW9xcGh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzMTcxMjgsImV4cCI6MjA5Njg5MzEyOH0.oBcLhqfYaQm14wNtu02FsfoWE2aJjXfYzCRrYL90qiQ'

const supabase = createClient(supabaseUrl, supabaseKey)

async function test() {
  const { data: profiles, error: pErr } = await supabase.from('profiles').select('*')
  console.log('Profiles:', profiles, pErr)

  const { data: journals, error: jErr } = await supabase.from('journals').select('*').limit(3)
  console.log('Journals:', journals, jErr)
}

test()
