import { supabase } from "../lib/supabase/cliente";
import type { Cliente, ClienteFormulario } from "../dominio/modelos/cliente";

/**
 * Servicio de Clientes.
 *
 * Regla de negocio: el teléfono es ÚNICO. Al guardar se traduce el error de
 * duplicado de la base de datos (código 23505) a un mensaje claro para el usuario.
 */

interface FilaCliente {
  id: string;
  nombre: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  notas: string | null;
  creado_en: string;
}

function mapear(f: FilaCliente): Cliente {
  return {
    id: f.id,
    nombre: f.nombre,
    telefono: f.telefono,
    correo: f.correo,
    direccion: f.direccion,
    notas: f.notas,
    creadoEn: f.creado_en,
  };
}

export const clienteService = {
  async listar(): Promise<Cliente[]> {
    const { data, error } = await supabase
      .from("clientes")
      .select("id, nombre, telefono, correo, direccion, notas, creado_en")
      .order("nombre", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as FilaCliente[]).map(mapear);
  },

  async guardar(form: ClienteFormulario): Promise<string> {
    const nombre = form.nombre.trim();
    const telefono = form.telefono.trim();
    if (!nombre) throw new Error("El nombre es obligatorio.");
    if (!telefono) throw new Error("El teléfono es obligatorio.");

    const payload = {
      nombre,
      telefono,
      correo: form.correo?.trim() || null,
      direccion: form.direccion?.trim() || null,
      notas: form.notas?.trim() || null,
    };

    const resultado = form.id
      ? await supabase.from("clientes").update(payload).eq("id", form.id).select("id").single()
      : await supabase.from("clientes").insert(payload).select("id").single();

    if (resultado.error) {
      // 23505 = violación de unicidad (teléfono repetido).
      if (resultado.error.code === "23505") {
        throw new Error("Ya existe un cliente con ese número de teléfono.");
      }
      throw new Error(resultado.error.message);
    }
    return resultado.data.id;
  },

  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from("clientes").delete().eq("id", id);
    if (error) {
      // FK restringida: el cliente tiene pedidos/cotizaciones asociados.
      throw new Error("No se puede eliminar: el cliente tiene pedidos o cotizaciones asociados.");
    }
  },
};
