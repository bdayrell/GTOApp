import dados from 'virtual:dados'
import { lerConfig } from '../domain/config.ts'
import { prepararSpot } from '../domain/spot-de-treino.ts'
import { carregarSpots } from '../domain/spot.ts'

export const config = lerConfig(dados.config)
export const spots = carregarSpots(dados.spots).map((s) => prepararSpot(s, config))
export const spotPorId = new Map(spots.map((s) => [s.id, s]))
