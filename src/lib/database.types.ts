export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      alumnos: {
        Row: {
          usuario_id: string
        }
        Insert: {
          usuario_id: string
        }
        Update: {
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alumnos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      boletas: {
        Row: {
          comprobante_path: string | null
          concepto: string
          creado_en: string
          estado: string
          fecha_vencimiento: string | null
          id: string
          id_transaccion_pasarela: string | null
          metodo_pago: string | null
          monto: number
          vinculo_id: string
        }
        Insert: {
          comprobante_path?: string | null
          concepto: string
          creado_en?: string
          estado?: string
          fecha_vencimiento?: string | null
          id?: string
          id_transaccion_pasarela?: string | null
          metodo_pago?: string | null
          monto: number
          vinculo_id: string
        }
        Update: {
          comprobante_path?: string | null
          concepto?: string
          creado_en?: string
          estado?: string
          fecha_vencimiento?: string | null
          id?: string
          id_transaccion_pasarela?: string | null
          metodo_pago?: string | null
          monto?: number
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "boletas_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      calificaciones: {
        Row: {
          anotacion_archivo_path: string | null
          anotaciones: string | null
          creado_en: string
          id: string
          nota: number | null
          referencia_id: string
          tipo_referencia: string
          vinculo_id: string
        }
        Insert: {
          anotacion_archivo_path?: string | null
          anotaciones?: string | null
          creado_en?: string
          id?: string
          nota?: number | null
          referencia_id: string
          tipo_referencia: string
          vinculo_id: string
        }
        Update: {
          anotacion_archivo_path?: string | null
          anotaciones?: string | null
          creado_en?: string
          id?: string
          nota?: number | null
          referencia_id?: string
          tipo_referencia?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calificaciones_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      codigos_vinculacion: {
        Row: {
          activo: boolean
          codigo: string
          creado_en: string
          fecha_expiracion: string | null
          id: string
          profesor_id: string
          usos_actuales: number
          usos_maximos: number | null
        }
        Insert: {
          activo?: boolean
          codigo: string
          creado_en?: string
          fecha_expiracion?: string | null
          id?: string
          profesor_id: string
          usos_actuales?: number
          usos_maximos?: number | null
        }
        Update: {
          activo?: boolean
          codigo?: string
          creado_en?: string
          fecha_expiracion?: string | null
          id?: string
          profesor_id?: string
          usos_actuales?: number
          usos_maximos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "codigos_vinculacion_profesor_id_fkey"
            columns: ["profesor_id"]
            isOneToOne: false
            referencedRelation: "profesores"
            referencedColumns: ["usuario_id"]
          },
        ]
      }
      cuestionarios: {
        Row: {
          creado_en: string
          es_de_examen: boolean
          fecha_limite: string | null
          id: string
          titulo: string
          vinculo_id: string
        }
        Insert: {
          creado_en?: string
          es_de_examen?: boolean
          fecha_limite?: string | null
          id?: string
          titulo: string
          vinculo_id: string
        }
        Update: {
          creado_en?: string
          es_de_examen?: boolean
          fecha_limite?: string | null
          id?: string
          titulo?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuestionarios_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      examenes: {
        Row: {
          archivo_examen_path: string | null
          archivo_respuesta_path: string | null
          comentario_entrega: string | null
          creado_en: string
          cuestionario_id: string | null
          estado: string
          fecha: string | null
          id: string
          indicaciones: string | null
          material_adicional_path: string | null
          tipo: string
          titulo: string
          vinculo_id: string
        }
        Insert: {
          archivo_examen_path?: string | null
          archivo_respuesta_path?: string | null
          comentario_entrega?: string | null
          creado_en?: string
          cuestionario_id?: string | null
          estado?: string
          fecha?: string | null
          id?: string
          indicaciones?: string | null
          material_adicional_path?: string | null
          tipo?: string
          titulo: string
          vinculo_id: string
        }
        Update: {
          archivo_examen_path?: string | null
          archivo_respuesta_path?: string | null
          comentario_entrega?: string | null
          creado_en?: string
          cuestionario_id?: string | null
          estado?: string
          fecha?: string | null
          id?: string
          indicaciones?: string | null
          material_adicional_path?: string | null
          tipo?: string
          titulo?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "examenes_cuestionario_id_fkey"
            columns: ["cuestionario_id"]
            isOneToOne: false
            referencedRelation: "cuestionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "examenes_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      material_repaso: {
        Row: {
          archivo_path: string | null
          creado_en: string
          id: string
          link: string | null
          titulo: string
          vinculo_id: string
        }
        Insert: {
          archivo_path?: string | null
          creado_en?: string
          id?: string
          link?: string | null
          titulo: string
          vinculo_id: string
        }
        Update: {
          archivo_path?: string | null
          creado_en?: string
          id?: string
          link?: string | null
          titulo?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_repaso_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      mensajes: {
        Row: {
          archivo_path: string | null
          creado_en: string
          eliminado: boolean
          emisor_id: string
          id: string
          leido: boolean
          texto: string | null
          vinculo_id: string
        }
        Insert: {
          archivo_path?: string | null
          creado_en?: string
          eliminado?: boolean
          emisor_id: string
          id?: string
          leido?: boolean
          texto?: string | null
          vinculo_id: string
        }
        Update: {
          archivo_path?: string | null
          creado_en?: string
          eliminado?: boolean
          emisor_id?: string
          id?: string
          leido?: boolean
          texto?: string | null
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mensajes_emisor_id_fkey"
            columns: ["emisor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones: {
        Row: {
          categoria: string
          creado_en: string
          id: string
          leido: boolean
          usuario_destino_id: string
          vinculo_id: string
        }
        Insert: {
          categoria: string
          creado_en?: string
          id?: string
          leido?: boolean
          usuario_destino_id: string
          vinculo_id: string
        }
        Update: {
          categoria?: string
          creado_en?: string
          id?: string
          leido?: boolean
          usuario_destino_id?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_usuario_destino_id_fkey"
            columns: ["usuario_destino_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      preguntas: {
        Row: {
          cuestionario_id: string
          enunciado: string
          id: string
          opciones: Json | null
          orden: number
          respuesta_correcta: string | null
          tipo: string
        }
        Insert: {
          cuestionario_id: string
          enunciado: string
          id?: string
          opciones?: Json | null
          orden: number
          respuesta_correcta?: string | null
          tipo: string
        }
        Update: {
          cuestionario_id?: string
          enunciado?: string
          id?: string
          opciones?: Json | null
          orden?: number
          respuesta_correcta?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "preguntas_cuestionario_id_fkey"
            columns: ["cuestionario_id"]
            isOneToOne: false
            referencedRelation: "cuestionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      profesores: {
        Row: {
          bio: string | null
          estado_suscripcion: string
          fecha_proxima_renovacion: string | null
          usuario_id: string
        }
        Insert: {
          bio?: string | null
          estado_suscripcion?: string
          fecha_proxima_renovacion?: string | null
          usuario_id: string
        }
        Update: {
          bio?: string | null
          estado_suscripcion?: string
          fecha_proxima_renovacion?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profesores_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      recordatorios: {
        Row: {
          boleta_id: string | null
          enviado: boolean
          fecha_disparo: string
          id: string
          mensaje: string | null
          vinculo_id: string
        }
        Insert: {
          boleta_id?: string | null
          enviado?: boolean
          fecha_disparo: string
          id?: string
          mensaje?: string | null
          vinculo_id: string
        }
        Update: {
          boleta_id?: string | null
          enviado?: boolean
          fecha_disparo?: string
          id?: string
          mensaje?: string | null
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recordatorios_boleta_id_fkey"
            columns: ["boleta_id"]
            isOneToOne: false
            referencedRelation: "boletas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      respuestas_alumno: {
        Row: {
          alumno_id: string
          comentario_general: string | null
          creado_en: string
          cuestionario_id: string
          estado: string
          id: string
          puntaje_auto: number | null
          puntajes_manuales: Json | null
          respuestas: Json
        }
        Insert: {
          alumno_id: string
          comentario_general?: string | null
          creado_en?: string
          cuestionario_id: string
          estado?: string
          id?: string
          puntaje_auto?: number | null
          puntajes_manuales?: Json | null
          respuestas: Json
        }
        Update: {
          alumno_id?: string
          comentario_general?: string | null
          creado_en?: string
          cuestionario_id?: string
          estado?: string
          id?: string
          puntaje_auto?: number | null
          puntajes_manuales?: Json | null
          respuestas?: Json
        }
        Relationships: [
          {
            foreignKeyName: "respuestas_alumno_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "alumnos"
            referencedColumns: ["usuario_id"]
          },
          {
            foreignKeyName: "respuestas_alumno_cuestionario_id_fkey"
            columns: ["cuestionario_id"]
            isOneToOne: false
            referencedRelation: "cuestionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      suscripciones_profesor: {
        Row: {
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          id: string
          id_transaccion_pasarela: string | null
          plan: string
          profesor_id: string
        }
        Insert: {
          estado: string
          fecha_fin?: string | null
          fecha_inicio: string
          id?: string
          id_transaccion_pasarela?: string | null
          plan: string
          profesor_id: string
        }
        Update: {
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          id_transaccion_pasarela?: string | null
          plan?: string
          profesor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suscripciones_profesor_profesor_id_fkey"
            columns: ["profesor_id"]
            isOneToOne: false
            referencedRelation: "profesores"
            referencedColumns: ["usuario_id"]
          },
        ]
      }
      tareas: {
        Row: {
          archivo_entrega_path: string | null
          archivo_path: string | null
          comentario_entrega: string | null
          creado_en: string
          descripcion: string | null
          estado: string
          fecha_entrega: string | null
          id: string
          permite_entrega_tardia: boolean
          titulo: string
          vinculo_id: string
        }
        Insert: {
          archivo_entrega_path?: string | null
          archivo_path?: string | null
          comentario_entrega?: string | null
          creado_en?: string
          descripcion?: string | null
          estado?: string
          fecha_entrega?: string | null
          id?: string
          permite_entrega_tardia?: boolean
          titulo: string
          vinculo_id: string
        }
        Update: {
          archivo_entrega_path?: string | null
          archivo_path?: string | null
          comentario_entrega?: string | null
          creado_en?: string
          descripcion?: string | null
          estado?: string
          fecha_entrega?: string | null
          id?: string
          permite_entrega_tardia?: boolean
          titulo?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tareas_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          creado_en: string
          id: string
          nombre: string
          notif_mensajes: boolean
          notif_pagos: boolean
          notif_tareas: boolean
          rol: string
          telefono: string | null
        }
        Insert: {
          creado_en?: string
          id: string
          nombre: string
          notif_mensajes?: boolean
          notif_pagos?: boolean
          notif_tareas?: boolean
          rol: string
          telefono?: string | null
        }
        Update: {
          creado_en?: string
          id?: string
          nombre?: string
          notif_mensajes?: boolean
          notif_pagos?: boolean
          notif_tareas?: boolean
          rol?: string
          telefono?: string | null
        }
        Relationships: []
      }
      vinculos: {
        Row: {
          alumno_id: string
          creado_en: string
          estado: string
          id: string
          profesor_id: string
        }
        Insert: {
          alumno_id: string
          creado_en?: string
          estado?: string
          id?: string
          profesor_id: string
        }
        Update: {
          alumno_id?: string
          creado_en?: string
          estado?: string
          id?: string
          profesor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vinculos_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "alumnos"
            referencedColumns: ["usuario_id"]
          },
          {
            foreignKeyName: "vinculos_profesor_id_fkey"
            columns: ["profesor_id"]
            isOneToOne: false
            referencedRelation: "profesores"
            referencedColumns: ["usuario_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancelar_suscripcion_profesor: {
        Args: { p_profesor_id: string }
        Returns: undefined
      }
      es_participante_del_vinculo: { Args: { v_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
