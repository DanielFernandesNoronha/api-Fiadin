import { Request, Response } from 'express'
import { clienteServico, logServico } from '../servico'
import { sucesso, erro, naoEncontrado, naoAutorizado } from '../util/respostas'
import { CriarClienteDTO, AtualizarClienteDTO } from '../dto'
import { fiadoDAO } from '../dao'

export class ClienteController {
  async listar(req: Request, res: Response): Promise<void> {
    try {
      const nome = req.query.nome as string | undefined
      const idDono = req.usuario?.id_dono;
      
      if (!idDono) { naoAutorizado(res, 'Usuário sem dono vinculado'); return; }

      const clientes = nome
        ? await clienteServico.buscarPorNome(nome, idDono)
        : await clienteServico.listarTodos(idDono)

      sucesso(res, clientes, 'Clientes listados com sucesso')
    } catch (error) {
      console.error('Erro ao listar clientes:', error)
      erro(res, 'Erro ao listar clientes', 500)
    }
  }

  async listarComFiados(req: Request, res: Response): Promise<void> {
    try {
      const idDono = req.usuario?.id_dono;
      if (!idDono) { naoAutorizado(res, 'Usuário sem dono vinculado'); return; }

      const clientes = await clienteServico.listarComFiados(idDono)
      sucesso(res, clientes, 'Clientes com fiados listados com sucesso')
    } catch (error) {
      console.error('Erro ao listar clientes com fiados:', error)
      erro(res, 'Erro ao listar clientes com fiados', 500)
    }
  }

  async buscarPorId(req: Request, res: Response): Promise<void> {
    try {
      const rawId = req.params.id
      const id = Array.isArray(rawId) ? rawId[0] : rawId
      const idDono = req.usuario?.id_dono;
      if (!idDono) { naoAutorizado(res, 'Usuário sem dono vinculado'); return; }

      if (!id) {
        erro(res, 'ID inválido')
        return
      }

      const cliente = await clienteServico.buscarPorId(id, idDono)

      if (!cliente) {
        naoEncontrado(res, 'Cliente não encontrado')
        return
      }

      sucesso(res, cliente, 'Cliente encontrado com sucesso')
    } catch (error) {
      console.error('Erro ao buscar cliente:', error)
      erro(res, 'Erro ao buscar cliente', 500)
    }
  }

  async cadastrar(req: Request, res: Response): Promise<void> {
    try {
      const { nome, telefone, endereco } = req.body
      const usuarioId = req.usuario?.id
      const idDono = req.usuario?.id_dono;

      if (!usuarioId || !idDono) {
        naoAutorizado(res, 'Usuário não autenticado ou sem dono')
        return
      }

      if (!nome) {
        erro(res, 'Nome é obrigatório')
        return
      }

      const dto: CriarClienteDTO = {
        nome,
        telefone,
        endereco
      }

      const cliente = await clienteServico.criar(dto, String(usuarioId), idDono)

      try {
        await logServico.registrarCadastroCliente(
          String(usuarioId),
          cliente.id,
          cliente.nome,
          idDono
        )
      } catch (logError) {
        console.error('Erro ao registrar log de cadastro de cliente:', logError)
      }

      sucesso(res, cliente, 'Cliente cadastrado com sucesso', 201)
    } catch (error) {
      console.error('Erro ao cadastrar cliente:', error)
      erro(res, 'Erro ao cadastrar cliente', 500)
    }
  }

  async atualizar(req: Request, res: Response): Promise<void> {
    try {
      const rawId = req.params.id
      const id = Array.isArray(rawId) ? rawId[0] : rawId
      const dto: AtualizarClienteDTO = req.body
      const idDono = req.usuario?.id_dono;
      if (!idDono) { naoAutorizado(res, 'Usuário sem dono vinculado'); return; }

      if (!id) {
        erro(res, 'ID inválido')
        return
      }

      const cliente = await clienteServico.atualizar(id, dto, idDono)

      try {
        await logServico.registrarAtualizacao(
          String(req.usuario?.id ?? '0'),
          'cliente',
          id,
          `Cliente ${cliente.nome} atualizado`,
          idDono
        )
      } catch (logError) {
        console.error('Erro ao registrar log de atualização de cliente:', logError)
      }

      sucesso(res, cliente, 'Cliente atualizado com sucesso')
    } catch (error) {
      console.error('Erro ao atualizar cliente:', error)
      if (error instanceof Error && error.message === 'Cliente não encontrado') {
        naoEncontrado(res, error.message)
        return
      }
      erro(res, 'Erro ao atualizar cliente', 500)
    }
  }

  async excluir(req: Request, res: Response): Promise<void> {
    try {
      const rawId = req.params.id
      const id = Array.isArray(rawId) ? rawId[0] : rawId
      const idDono = req.usuario?.id_dono;
      if (!idDono) { naoAutorizado(res, 'Usuário sem dono vinculado'); return; }

      if (!id) {
        erro(res, 'ID inválido')
        return
      }

      await clienteServico.excluir(id, idDono)

      try {
        await logServico.registrarExclusao(
          String(req.usuario?.id ?? '0'),
          'cliente',
          id,
          `Cliente ${id} excluído`,
          idDono
        )
      } catch (logError) {
        console.error('Erro ao registrar log de exclusão de cliente:', logError)
      }

      sucesso(res, null, 'Cliente excluído com sucesso')
    } catch (error) {
      console.error('Erro ao excluir cliente:', error)
      if (error instanceof Error && error.message === 'Cliente não encontrado') {
        naoEncontrado(res, error.message)
        return
      }
      erro(res, error instanceof Error ? error.message : 'Erro ao excluir cliente', 400)
    }
  }

  async registrarPagamento(req: Request, res: Response): Promise<void> {
    try {
      const rawId = req.params.id
      const id = Array.isArray(rawId) ? rawId[0] : rawId
      const { valor } = req.body
      const idDono = req.usuario?.id_dono;
      const usuarioId = req.usuario?.id;

      if (!idDono || !usuarioId) { naoAutorizado(res, 'Usuário não autenticado ou sem dono'); return; }

      if (!id) {
        erro(res, 'ID de cliente inválido')
        return
      }

      const valorPagamento = Number(valor);
      if (isNaN(valorPagamento) || valorPagamento <= 0) {
        erro(res, 'Valor de pagamento deve ser um número maior que zero')
        return
      }

      // Vamos obter todos os fiados desse cliente
      const fiados = await fiadoDAO.listarPorCliente(id, idDono);
      // Filtramos apenas os em aberto e ordenamos por data de criação ASC (mais antigos primeiro)
      const fiadosAbertos = fiados
        .filter(f => f.status === 'ABERTO')
        .sort((a, b) => a.dataCriacao.getTime() - b.dataCriacao.getTime());

      let valorRestante = valorPagamento;
      const fiadosAtualizados: any[] = [];

      for (const fiado of fiadosAbertos) {
        if (valorRestante <= 0) break;

        const saldoPendente = fiado.valor - fiado.valorPago;
        if (saldoPendente <= 0) continue;

        if (valorRestante >= saldoPendente) {
          // Quita este fiado completamente
          const fiadoQuitado = fiado.quitar();
          await fiadoDAO.atualizar(fiadoQuitado, idDono);
          fiadosAtualizados.push(fiadoQuitado);
          valorRestante -= saldoPendente;
        } else {
          // Amortiza parcialmente este fiado
          const fiadoAmortizado = fiado.amortizar(valorRestante);
          await fiadoDAO.atualizar(fiadoAmortizado, idDono);
          fiadosAtualizados.push(fiadoAmortizado);
          valorRestante = 0;
        }
      }

      // Registra no log de auditoria
      try {
        await logServico.registrarPagamentoCliente(
          String(usuarioId),
          id,
          valorPagamento,
          idDono
        );
      } catch (logError) {
        console.error('Erro ao registrar log de pagamento de cliente:', logError);
      }

      sucesso(res, {
        valorRecebido: valorPagamento,
        valorSobra: valorRestante,
        fiadosAfetados: fiadosAtualizados.map(f => ({ id: f.id, status: f.status, valorPago: f.valorPago }))
      }, 'Pagamento registrado e amortizado com sucesso');
    } catch (error) {
      console.error('Erro ao registrar pagamento do cliente:', error)
      erro(res, 'Erro ao registrar pagamento do cliente', 500)
    }
  }
}

export const clienteController = new ClienteController()
