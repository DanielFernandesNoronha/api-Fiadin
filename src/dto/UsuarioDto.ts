import { TipoUsuario } from '../modelo/Usuario'

// DTO para criação de usuário (entrada)
export type CriarUsuarioDTO = {
  nome: string
  email: string
  senha: string
  tipo: TipoUsuario
  id_dono?: number | undefined
}

// DTO para atualização de usuário (entrada)
export type AtualizarUsuarioDTO = {
  nome?: string
  email?: string
  senha?: string
}

// DTO para resposta pública de usuário (saída - sem senha)
export type UsuarioRespostaDTO = {
  id: number
  nome: string
  email: string
  tipo: TipoUsuario
  dataCriacao: Date
  id_dono?: number | undefined
}

// DTO para login (entrada)
export type LoginDTO = {
  email: string
  senha: string
}

// DTO para resposta de login (saída)
export type LoginRespostaDTO = {
  token: string
  usuario: {
    id: number
    nome: string
    tipo: TipoUsuario
    id_dono?: number | undefined
  }
}

// DTO para payload do JWT
export type JwtPayloadDTO = {
  id: number
  nome: string
  email: string
  tipo: TipoUsuario
  id_dono: number
  iat?: number
  exp?: number
}
