import { createClient } from "@supabase/supabase-js";

/**
 * Cliente único de Supabase para toda la aplicación (patrón singleton).
 *
 * Por qué un solo cliente: comparte la sesión de autenticación y la caché interna;
 * crear varios provocaría sesiones inconsistentes y conexiones duplicadas.
 *
 * Seguridad: se usa la clave pública (publishable). El acceso a los datos está
 * protegido por las políticas RLS definidas en la base de datos, no por la clave.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const clavePublica = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !clavePublica) {
  throw new Error(
    "Faltan las variables de entorno de Supabase. Revisa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local",
  );
}

export const supabase = createClient(url, clavePublica, {
  auth: {
    persistSession: true, // mantiene la sesión entre recargas
    autoRefreshToken: true,
  },
});
