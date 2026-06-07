import { Cliente } from '../modelo/Cliente'
import { clienteDAO } from '../dao'
import { 
  CriarClienteDTO, 
  AtualizarClienteDTO, 
  ClienteRespostaDTO,
  ClienteComFiadosDTO 
} from '../dto/ClienteDto'

export class ClienteServico {
  
  // Converte Cliente para DTO de resposta
  private toRespostaDTO(cliente: Cliente): ClienteRespostaDTO {
    return {
      id: cliente.id,
      nome: cliente.nome,
      telefone: cliente.telefone,
      endereco: cliente.endereco,
      criadoPor: cliente.criadoPor,
      dataCriacao: cliente.dataCriacao
    }
  }

  async criar(dto: CriarClienteDTO, usuarioId: string, idDono: number): Promise<ClienteRespostaDTO> {
    // Criar entidade Cliente
    const cliente = Cliente.build(dto.nome, usuarioId, dto.telefone, dto.endereco)

    // Persistir no banco
    await clienteDAO.criar(cliente, idDono)

    return this.toRespostaDTO(cliente)
  }

  async buscarPorId(id: string, idDono: number): Promise<ClienteRespostaDTO | null> {
    const cliente = await clienteDAO.buscarPorId(id, idDono)
    if (!cliente) {
      return null
    }
    return this.toRespostaDTO(cliente)
  }

  async listarTodos(idDono: number): Promise<ClienteRespostaDTO[]> {
    const clientes = await clienteDAO.listarTodos(idDono)
    return clientes.map(c => this.toRespostaDTO(c))
  }

  async listarComFiados(idDono: number): Promise<ClienteComFiadosDTO[]> {
    return await clienteDAO.listarComTotalFiados(idDono)
  }

  async buscarPorNome(nome: string, idDono: number): Promise<ClienteRespostaDTO[]> {
    const clientes = await clienteDAO.buscarPorNome(nome, idDono)
    return clientes.map(c => this.toRespostaDTO(c))
  }

  async atualizar(id: string, dto: AtualizarClienteDTO, idDono: number): Promise<ClienteRespostaDTO> {
    // Buscar cliente existente
    let cliente = await clienteDAO.buscarPorId(id, idDono)
    if (!cliente) {
      throw new Error('Cliente não encontrado')
    }

    // Aplicar alterações usando métodos imutáveis
    if (dto.nome) {
      cliente = cliente.alterarNome(dto.nome)
    }

    if (dto.telefone !== undefined) {
      cliente = cliente.alterarTelefone(dto.telefone || null)
    }

    if (dto.endereco !== undefined) {
      cliente = cliente.alterarEndereco(dto.endereco || null)
    }

    // Persistir alterações
    await clienteDAO.atualizar(cliente, idDono)

    return this.toRespostaDTO(cliente)
  }

  async excluir(id: string, idDono: number): Promise<void> {
    const cliente = await clienteDAO.buscarPorId(id, idDono)
    if (!cliente) {
      throw new Error('Cliente não encontrado')
    }

    // Verificar se cliente tem fiados em aberto
    const temFiadosAbertos = await clienteDAO.temFiadosAbertos(id, idDono)
    if (temFiadosAbertos) {
      throw new Error('Não é possível excluir cliente com fiados em aberto')
    }

    await clienteDAO.excluir(id, idDono)
  }
}

export const clienteServico = new ClienteServico()
