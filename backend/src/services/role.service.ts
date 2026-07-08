import type { RoleCode } from '../dto/auth.dto';
import { HttpError } from '../utils/http-error';
import { withRetries } from '../utils/retry';
import { RoleRepository } from '../repositories/role.repository';

const defaultRoles: Array<{ code: RoleCode; name: string }> = [
  { code: 'admin', name: 'Administrador' },
  { code: 'medico', name: 'Médico' },
  { code: 'paciente', name: 'Paciente' },
];

export class RoleService {
  constructor(private readonly roleRepository: RoleRepository) {}

  async ensureDefaultRoles() {
    return withRetries(() => this.roleRepository.ensureDefaults(defaultRoles), {
      label: 'Bootstrap de roles',
      attempts: 4,
      delayMs: 800,
    });
  }

  async getRoleByCode(code: RoleCode) {
    const role = await this.roleRepository.findByCode(code);

    if (!role) {
      throw new HttpError(400, 'El rol solicitado no existe en el sistema.');
    }

    return role;
  }
}