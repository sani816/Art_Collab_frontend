import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  "https://albmmhvtclhgvrxxvlen.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFsYm1taHZ0Y2xoZ3ZyeHh2bGVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE3NDU1NDEsImV4cCI6MjA4NzMyMTU0MX0.er7qPASwT02wmWOh5cQV6Ge0ihazhJFnAeJK7rCX2eU"
);