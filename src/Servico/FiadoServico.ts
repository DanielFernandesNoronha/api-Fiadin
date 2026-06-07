import { Fiado, StatusFiado } from '../modelo/Fiado'
import { fiadoDAO } from '../dao'
import { clienteDAO } from '../dao'
import { 
  CriarFiadoDTO, 
  AtualizarFiadoDTO, 
  FiadoRespostaDTO,
  FiadoComClienteDTO,
  FiltroFiadoDTO,
  ResumoFinanceiroDTO 
} from '../dto/FiadoDto'

export class FiadoServico {
  
  // Converte Fiado para DTO de resposta
  private toRespostaDTO(fiado: Fiado): FiadoRespostaDTO {
    return {
      id: fiado.id,
      clienteId: fiado.clienteId,
      descricao: fiado.descricao,
      valor: fiado.valor,
      valorPago: fiado.valorPago,
      status: fiado.status,
      registradoPor: fiado.registradoPor,
      dataCriacao: fiado.dataCriacao,
      dataQuitacao: fiado.dataQuitacao
    }
  }

  async criar(dto: CriarFiadoDTO, usuarioId: string, idDono: number): Promise<FiadoRespostaDTO> {
    // Verificar se cliente existe
    const cliente = await clienteDAO.buscarPorId(dto.clienteId, idDono)
    if (!cliente) {
      throw new Error('Cliente não encontrado')
    }

    // Validar valor
    if (dto.valor <= 0) {
      throw new Error('Valor deve ser maior que zero')
    }

    // Criar entidade Fiado
    let fiado = Fiado.build(dto.clienteId, dto.descricao, dto.valor, usuarioId)
    if (dto.status === StatusFiado.QUITADO) {
      fiado = fiado.quitar()
    }

    // Persistir no banco
    await fiadoDAO.criar(fiado, idDono)

    return this.toRespostaDTO(fiado)
  }

  async buscarPorId(id: string, idDono: number): Promise<FiadoRespostaDTO | null> {
    const fiado = await fiadoDAO.buscarPorId(id, idDono)
    if (!fiado) {
      return null
    }
    return this.toRespostaDTO(fiado)
  }

  async listarTodos(idDono: number): Promise<FiadoRespostaDTO[]> {
    const fiados = await fiadoDAO.listarTodos(idDono)
    return fiados.map(f => this.toRespostaDTO(f))
  }

  async listarPorCliente(clienteId: string, idDono: number): Promise<FiadoRespostaDTO[]> {
    const fiados = await fiadoDAO.listarPorCliente(clienteId, idDono)
    return fiados.map(f => this.toRespostaDTO(f))
  }

  async listarPorStatus(status: StatusFiado, idDono: number): Promise<FiadoRespostaDTO[]> {
    const fiados = await fiadoDAO.listarPorStatus(status, idDono)
    return fiados.map(f => this.toRespostaDTO(f))
  }

  async listarComFiltros(filtros: FiltroFiadoDTO, idDono: number): Promise<FiadoRespostaDTO[]> {
    const fiados = await fiadoDAO.listarComFiltros(filtros, idDono)
    return fiados.map(f => this.toRespostaDTO(f))
  }

  async listarComCliente(idDono: number): Promise<FiadoComClienteDTO[]> {
    return await fiadoDAO.listarComDadosCliente(idDono)
  }

  async atualizar(id: string, dto: AtualizarFiadoDTO, idDono: number): Promise<FiadoRespostaDTO> {
    // Buscar fiado existente
    let fiado = await fiadoDAO.buscarPorId(id, idDono)
    if (!fiado) {
      throw new Error('Fiado não encontrado')
    }

    // Não permitir alterar fiado quitado
    if (fiado.estaQuitado()) {
      throw new Error('Não é possível alterar fiado já quitado')
    }

    // Aplicar alterações usando métodos imutáveis
    if (dto.descricao) {
      fiado = fiado.alterarDescricao(dto.descricao)
    }

    if (dto.valor !== undefined) {
      if (dto.valor <= 0) {
        throw new Error('Valor deve ser maior que zero')
      }
      fiado = fiado.alterarValor(dto.valor)
    }

    // Persistir alterações
    await fiadoDAO.atualizar(fiado, idDono)

    return this.toRespostaDTO(fiado)
  }

  async quitar(id: string, idDono: number): Promise<FiadoRespostaDTO> {
    // Buscar fiado existente
    let fiado = await fiadoDAO.buscarPorId(id, idDono)
    if (!fiado) {
      throw new Error('Fiado não encontrado')
    }

    // Verificar se já está quitado
    if (fiado.estaQuitado()) {
      throw new Error('Fiado já está quitado')
    }

    // Quitar usando método imutável
    fiado = fiado.quitar()

    // Persistir alterações
    await fiadoDAO.atualizar(fiado, idDono)

    return this.toRespostaDTO(fiado)
  }

  async reabrir(id: string, idDono: number): Promise<FiadoRespostaDTO> {
    // Buscar fiado existente
    let fiado = await fiadoDAO.buscarPorId(id, idDono)
    if (!fiado) {
      throw new Error('Fiado não encontrado')
    }

    // Verificar se está quitado
    if (fiado.estaAberto()) {
      throw new Error('Fiado já está aberto')
    }

    // Reabrir usando método imutável
    fiado = fiado.reabrir()

    // Persistir alterações
    await fiadoDAO.atualizar(fiado, idDono)

    return this.toRespostaDTO(fiado)
  }

  async obterResumoFinanceiro(idDono: number): Promise<ResumoFinanceiroDTO> {
    return await fiadoDAO.obterResumoFinanceiro(idDono)
  }

  async excluir(id: string, idDono: number): Promise<void> {
    const fiado = await fiadoDAO.buscarPorId(id, idDono)
    if (!fiado) {
      throw new Error('Fiado não encontrado')
    }

    await fiadoDAO.excluir(id, idDono)
  }
}

export const fiadoServico = new FiadoServico()
