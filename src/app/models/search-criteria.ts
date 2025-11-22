export interface SearchCriteria {
  // CRITERIOS DE AISLAMIENTO/ENTORNO
  noiseTolerance: number; // 1 (Silencio total) a 10 (Ruidoso)
  urbanDensity: number;   // 1 (Naturaleza/Baja) a 10 (Urbano/Densa)
  safetyPriority: number; // 1 (Anonimato) a 10 (Máxima Seguridad)

  // CRITERIOS DE RECURSOS/FINANCIEROS
  budgetLevel: number;    // 1 (Económico/Público) a 10 (Lujo/Élite)
  needsHighSpeedNet: boolean; // Requisito binario de Bran

  // CRITERIOS DE ESTILO DE VIDA/MOVILIDAD
  walkabilityScore: number;     // 1 (Coche Obligatorio) a 10 (Todo a pie)
  transport24_7: boolean;       // Requisito binario de Arya
  needsMobilityAccess: boolean; // Requisito binario de Bran

  // CRITERIOS COMUNITARIOS/SOCIALES
  communalFocus: number;          // 1 (Aislado) a 10 (Comunidad fuerte)
  localBusinessDensity: number; // 1 (Cadenas) a 10 (Negocios Locales/Éticos)

  // CRITERIOS DE AMENIDADES ESPECÍFICAS
  isPetFriendly: boolean;       // Requisito binario de Daenerys
  culturalGastronomic: number;  // 1 (Bajo) a 10 (Epicentro)
  eliteAmenities: boolean;      // Requisito binario de Cersei (Acceso a escuelas/tiendas de élite)
}
