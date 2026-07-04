import { describe, expect, it } from 'vitest';
import { registerAuthSchema } from './auth.dto';

describe('registerAuthSchema', () => {
  it('acepta roles públicos medico y paciente', () => {
    const medico = registerAuthSchema.safeParse({
      fullName: 'Dra. Ana Torres',
      email: 'ana@gemela.ai',
      password: 'demo12345',
      role: 'medico',
    });

    const paciente = registerAuthSchema.safeParse({
      fullName: 'María García',
      email: 'maria@gemela.ai',
      password: 'demo12345',
      role: 'paciente',
    });

    expect(medico.success).toBe(true);
    expect(paciente.success).toBe(true);
  });

  it('rechaza registro con rol admin', () => {
    const result = registerAuthSchema.safeParse({
      fullName: 'Admin User',
      email: 'admin@gemela.ai',
      password: 'demo12345',
      role: 'admin',
    });

    expect(result.success).toBe(false);
  });
});
