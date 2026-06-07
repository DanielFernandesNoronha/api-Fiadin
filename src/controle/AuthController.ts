/**
 * Controller de Autenticação
 * Gerencia login e registro de usuários
 */

import { Request, Response } from 'express';
import { usuarioDAO, logDAO } from '../dao';
import { hashSenha, compararSenha } from '../util/criptografia';
import { gerarToken } from '../util/jwt';
import { sucesso, erro, naoAutorizado } from '../util/respostas';
import { TipoUsuario, TipoAcao, UsuarioPublico, Log } from '../modelo';
import type { LoginResposta } from '../modelo';

/**
 * Classe Controller para autenticação
 */
export class AuthController {
  /**
   * POST /login
   * Realiza login do usuário
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, senha } = req.body;

      if (!email || !senha) {
        erro(res, 'Email e senha são obrigatórios');
        return;
      }

      const usuario = await usuarioDAO.buscarPorEmail(email);

      if (!usuario) {
        naoAutorizado(res, 'Credenciais inválidas');
        return;
      }

      const senhaValida = await compararSenha(senha, usuario.senha);

      if (!senhaValida) {
        naoAutorizado(res, 'Credenciais inválidas');
        return;
      }

      const id_dono = usuario.id_dono || usuario.id!;

      const token = gerarToken({
        id: usuario.id!,
        nome: usuario.nome,
        email: usuario.email,
        tipo: usuario.tipo,
        id_dono
      });

      // ✅ LOG CORRIGIDO
      const log = Log.build(
        usuario.id!,
        TipoAcao.LOGIN,
        `Usuário ${usuario.nome} realizou login`,
        'usuarios',
        usuario.id!,
        id_dono
      );

      await logDAO.registrar(log);

      const resposta: LoginResposta = {
        token,
        usuario: {
          id: usuario.id!,
          nome: usuario.nome,
          tipo: usuario.tipo,
          id_dono
        }
      };

      sucesso(res, resposta, 'Login realizado com sucesso');
    } catch (error) {
      console.error('Erro no login:', error);
      erro(res, 'Erro ao realizar login', 500);
    }
  }

  /**
   * POST /usuarios
   * Cadastra um novo usuário
   */
  async cadastrar(req: Request, res: Response): Promise<void> {
    try {
      console.log('BODY RECEBIDO:', req.body);
      const { nome, email, senha, tipo } = req.body;
      const usuarioLogado = req.usuario;

      if (!nome || !email || !senha || !tipo) {
        erro(res, 'Nome, email, senha e tipo são obrigatórios');
        return;
      }

      if (!Object.values(TipoUsuario).includes(tipo)) {
        erro(res, 'Tipo de usuário inválido. Use DONO ou FUNCIONARIO');
        return;
      }

      const usuarioExistente = await usuarioDAO.buscarPorEmail(email);
      if (usuarioExistente) {
        erro(res, 'Este email já está cadastrado');
        return;
      }

      // Se estiver logado, apenas DONO pode cadastrar outros usuários
      if (usuarioLogado && usuarioLogado.tipo !== TipoUsuario.DONO) {
        erro(res, 'Apenas o dono pode cadastrar novos usuários', 403);
        return;
      }

      // Se não estiver logado, não pode cadastrar funcionários (apenas novos Donos/empresas)
      if (tipo === TipoUsuario.FUNCIONARIO && !usuarioLogado) {
        erro(res, 'Apenas o dono logado pode cadastrar funcionários', 403);
        return;
      }

      const senhaCriptografada = await hashSenha(senha);

      // Define o id_dono (compartilha o mesmo id_dono se cadastrado por usuário logado)
      const id_dono = usuarioLogado ? usuarioLogado.id_dono : undefined;

      const novoId = await usuarioDAO.criar({
        nome,
        email,
        senha: senhaCriptografada,
        tipo,
        id_dono
      });

      // O id_dono real do registro (se for dono criado sem estar logado, ele próprio é o dono)
      const idDonoLog = id_dono || novoId;

      // ✅ LOG CORRIGIDO
      const log = Log.build(
        usuarioLogado?.id || novoId,
        TipoAcao.CADASTRO_USUARIO,
        `Usuário ${nome} (${tipo}) cadastrado`,
        'usuarios',
        novoId,
        idDonoLog
      );

      await logDAO.registrar(log);

      const usuarioCriado = await usuarioDAO.buscarPorId(novoId);

      const usuarioPublico: UsuarioPublico = {
        id: usuarioCriado!.id!,
        nome: usuarioCriado!.nome,
        email: usuarioCriado!.email,
        tipo: usuarioCriado!.tipo,
        dataCriacao: usuarioCriado!.dataCriacao,
        id_dono: usuarioCriado!.id_dono
      };

      sucesso(res, usuarioPublico, 'Usuário cadastrado com sucesso', 201);
    } catch (error) {
      console.error('Erro no cadastro:', error);
      erro(res, 'Erro ao cadastrar usuário', 500);
    }
  }

  /**
   * GET /usuarios/me
   * Retorna dados do usuário autenticado
   */
  async perfil(req: Request, res: Response): Promise<void> {
    try {
      const usuarioId = req.usuario?.id;

      if (!usuarioId) {
        naoAutorizado(res, 'Usuário não autenticado');
        return;
      }

      const usuario = await usuarioDAO.buscarPorId(usuarioId);

      if (!usuario) {
        erro(res, 'Usuário não encontrado', 404);
        return;
      }

      const usuarioPublico: UsuarioPublico = {
        id: usuario.id!,
        nome: usuario.nome,
        email: usuario.email,
        tipo: usuario.tipo,
        dataCriacao: usuario.dataCriacao,
        id_dono: usuario.id_dono
      };

      sucesso(res, usuarioPublico, 'Perfil obtido com sucesso');
    } catch (error) {
      console.error('Erro ao obter perfil:', error);
      erro(res, 'Erro ao obter perfil', 500);
    }
  }
}

export const authController = new AuthController();