import type { RoleCode } from '../dto/auth.dto';
import { HttpError } from '../utils/http-error';
import { RoleRepository } from '../repositories/role.repository';

const defaultRoles: Array<{ code: RoleCode; name: string }> = [
  { code: 'admin', name: 'Administrador' },
  { code: 'medico', name: 'Médico' },
  { code: 'paciente', name: 'Paciente' },
];

export class RoleService {
  constructor(private readonly roleRepository: RoleRepository) {}

  async ensureDefaultRoles() {
    return this.roleRepository.ensureDefaults(defaultRoles);
  }

  async getRoleByCode(code: RoleCode) {
    const role = await this.roleRepository.findByCode(code);

    if (!role) {
      throw new HttpError(400, 'El rol solicitado no existe en el sistema.');
    }

    return role;
  }
}