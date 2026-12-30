import dados from 'virtual:dados'
import { lerConfig } from '../domain/config.ts'
import { lerJornada, naOrdem } from '../domain/jornada.ts'
import { prepararSpot } from '../domain/spot-de-treino.ts'
import { carregarSpots } from '../domain/spot.ts'

export const config = lerConfig(dados.config)
export const jornada = lerJornada(dados.jornada)
/** Sempre nesta ordem, em todas as telas. */
export const spots = naOrdem(carregarSpots(dados.spots), jornada).map((s) => prepararSpot(s, config))
export const spotPorId = new Map(spots.map((s) => [s.id, s]))
