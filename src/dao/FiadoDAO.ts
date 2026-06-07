/**
 * DAO de Fiado
 * Responsável por todas as operações de banco de dados relacionadas a fiados
 */

import { query } from '../util/database'
import { Fiado, StatusFiado } from '../modelo/Fiado'
import {
  FiltroFiadoDTO,
  FiadoComClienteDTO,
  ResumoFinanceiroDTO
} from '../dto/FiadoDto'

// Interface para resultados do banco
interface FiadoRow {
  id: string
  cliente_id: string
  descricao: string
  valor: number
  valor_pago: number
  status: StatusFiado
  registrado_por: string
  data_criacao: Date
  data_quitacao: Date | null
}

interface FiadoComClienteRow {
  id: string
  descricao: string
  valor: number
  valor_pago: number
  status: StatusFiado
  data_criacao: Date
  data_quitacao: Date | null
  cliente_id: string
  cliente_nome: string
}

interface ResumoRow {
  total_aberto: number
  total_quitado: number
  quantidade_abertos: number
  quantidade_quitados: number
}

export class FiadoDAO {

  // Converte row do banco para entidade Fiado
  private toEntity(row: FiadoRow): Fiado {
    return Fiado.construir(
      row.id,
      row.cliente_id,
      row.descricao,
      Number(row.valor),
      Number(row.valor_pago ?? 0),
      row.status as StatusFiado,
      row.registrado_por,
      new Date(row.data_criacao),
      row.data_quitacao ? new Date(row.data_quitacao) : null
    )
  }

  async criar(fiado: Fiado, idDono: number): Promise<void> {
    const sql = `
      INSERT INTO fiados (
        id,
        cliente_id,
        descricao,
        valor,
        valor_pago,
        status,
        registrado_por,
        data_criacao,
        id_dono
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `

    await query(sql, [
      fiado.id,
      fiado.clienteId,
      fiado.descricao,
      fiado.valor,
      fiado.valorPago,
      fiado.status,
      fiado.registradoPor,
      fiado.dataCriacao,
      idDono
    ])
  }

  async buscarPorId(id: string, idDono: number): Promise<Fiado | null> {
    const sql = `
      SELECT *
      FROM fiados
      WHERE id = $1 AND id_dono = $2
    `

    const rows = await query<FiadoRow[]>(sql, [id, idDono])

    return rows.length > 0 ? this.toEntity(rows[0]!) : null
  }

  async listarTodos(idDono: number): Promise<Fiado[]> {
    const sql = `
      SELECT *
      FROM fiados
      WHERE id_dono = $1
      ORDER BY data_criacao DESC
    `

    const rows = await query<FiadoRow[]>(sql, [idDono])

    return rows.map(row => this.toEntity(row))
  }

  async listarPorCliente(clienteId: string, idDono: number): Promise<Fiado[]> {
    const sql = `
      SELECT *
      FROM fiados
      WHERE cliente_id = $1 AND id_dono = $2
      ORDER BY data_criacao DESC
    `

    const rows = await query<FiadoRow[]>(sql, [clienteId, idDono])

    return rows.map(row => this.toEntity(row))
  }

  async listarPorStatus(status: StatusFiado, idDono: number): Promise<Fiado[]> {
    const sql = `
      SELECT *
      FROM fiados
      WHERE status = $1 AND id_dono = $2
      ORDER BY data_criacao DESC
    `

    const rows = await query<FiadoRow[]>(sql, [status, idDono])

    return rows.map(row => this.toEntity(row))
  }

  async listarComFiltros(filtros: FiltroFiadoDTO, idDono: number): Promise<Fiado[]> {
    let sql = `SELECT * FROM fiados WHERE id_dono = $1`
    const params: any[] = [idDono]
    let paramIndex = 2

    if (filtros.clienteId) {
      sql += ` AND cliente_id = $${paramIndex++}`
      params.push(filtros.clienteId)
    }

    if (filtros.status) {
      sql += ` AND status = $${paramIndex++}`
      params.push(filtros.status)
    }

    if (filtros.dataInicio) {
      sql += ` AND data_criacao >= $${paramIndex++}`
      params.push(filtros.dataInicio)
    }

    if (filtros.dataFim) {
      sql += ` AND data_criacao <= $${paramIndex++}`
      params.push(filtros.dataFim)
    }

    sql += ` ORDER BY data_criacao DESC`

    const rows = await query<FiadoRow[]>(sql, params)

    return rows.map(row => this.toEntity(row))
  }

  async listarComDadosCliente(idDono: number): Promise<FiadoComClienteDTO[]> {
    const sql = `
      SELECT 
        f.id,
        f.descricao,
        f.valor,
        f.valor_pago,
        f.status,
        f.data_criacao,
        f.data_quitacao,
        c.id as cliente_id,
        c.nome as cliente_nome
      FROM fiados f
      JOIN clientes c ON f.cliente_id = c.id
      WHERE f.id_dono = $1
      ORDER BY f.data_criacao DESC
    `

    const rows = await query<FiadoComClienteRow[]>(sql, [idDono])

    return rows.map(row => ({
      id: row.id,
      descricao: row.descricao,
      valor: Number(row.valor),
      valorPago: Number(row.valor_pago ?? 0),
      status: row.status as StatusFiado,
      dataCriacao: new Date(row.data_criacao),
      dataQuitacao: row.data_quitacao ? new Date(row.data_quitacao) : null,
      cliente: {
        id: row.cliente_id,
        nome: row.cliente_nome
      }
    }))
  }

  async atualizar(fiado: Fiado, idDono: number): Promise<void> {
    const sql = `
      UPDATE fiados
      SET
        descricao = $1,
        valor = $2,
        valor_pago = $3,
        status = $4,
        data_quitacao = $5
      WHERE id = $6 AND id_dono = $7
    `

    await query(sql, [
      fiado.descricao,
      fiado.valor,
      fiado.valorPago,
      fiado.status,
      fiado.dataQuitacao,
      fiado.id,
      idDono
    ])
  }

  async excluir(id: string, idDono: number): Promise<void> {
    const sql = `
      DELETE FROM fiados
      WHERE id = $1 AND id_dono = $2
    `

    await query(sql, [id, idDono])
  }

  async obterResumoFinanceiro(idDono: number): Promise<ResumoFinanceiroDTO> {
    const sql = `
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'ABERTO' THEN valor - valor_pago ELSE 0 END), 0) as total_aberto,
        COALESCE(SUM(valor_pago), 0) as total_recebido,
        COUNT(CASE WHEN status = 'ABERTO' THEN 1 END) as qtd_abertos,
        COUNT(CASE WHEN status = 'QUITADO' THEN 1 END) as qtd_quitados
      FROM fiados
      WHERE id_dono = $1
    `

    const rows = await query<any[]>(sql, [idDono])
    const result = rows[0] || {
      total_aberto: 0,
      total_recebido: 0,
      qtd_abertos: 0,
      qtd_quitados: 0
    }

    return {
      totalAberto: Number(result.total_aberto),
      totalQuitado: Number(result.total_recebido),
      quantidadeAbertos: Number(result.qtd_abertos),
      quantidadeQuitados: Number(result.qtd_quitados)
    }
  }
}

export const fiadoDAO = new FiadoDAO()