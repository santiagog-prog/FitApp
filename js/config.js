// Datos del proyecto de Supabase (Settings → API).
// La clave "anon / publishable" puede ser pública: los permisos los pone la base.
// NUNCA pegues aquí la clave "service_role" / "secret".
window.FITAPP_CONFIG = {
  SUPABASE_URL: "https://afzhkcuyocklhyiivdal.supabase.co",
  SUPABASE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmemhrY3V5b2NrbGh5aWl2ZGFsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzODU4NTIsImV4cCI6MjEwMDk2MTg1Mn0.HdyaeqCkMqpFxQALGC1PGIdXgfLVJ90gEZgcsMQtoLU",
  AVISOS_CLAVE: "BHv_JOKapvUiRgVo1xKyu67ryR1-8MCEmhJfSuZBx0UOGZtKkHxnYplyujt2HPzbcT4ZwjyFFtm22s46Faa7U6M",   // pública; la privada va en GitHub, en el secreto AVISOS_PRIVADA
  ATAJO_IPHONE: "",   // enlace de iCloud del atajo que manda los datos de Salud; vacío = no se muestra
  IA: false,   // true cuando la función "ia" ya esté publicada en Supabase con su clave (foto de comida y respuestas al momento)
  WHATSAPP_COACH: "593969067196"   // con código de país y sin "+", ej: 5939XXXXXXXX
};
