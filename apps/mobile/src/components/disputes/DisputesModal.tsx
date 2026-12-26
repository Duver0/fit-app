import { useCallback } from 'react'
import { View, Text, TouchableOpacity, Modal, FlatList, ActivityIndicator } from 'react-native'
import { useDisputes, type DisputeVoteOption } from '@/hooks/useDisputes'
import { showErrorToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface DisputesModalProps {
  /** Marca cuyas disputas se muestran; null = cerrado. */
  performanceId: string | null
  isOwnMark: boolean
  currentUserId?: string
  onClose: () => void
  /** Abrir el formulario para disputar esta marca. */
  onDispute: () => void
}

/** Disputas de una marca: ver, votar o iniciar una nueva. */
export function DisputesModal({ performanceId, isOwnMark, currentUserId, onClose, onDispute }: DisputesModalProps) {
  const { colors } = useTheme()
  const { disputes, isLoading: disputesLoading, isVoting, vote } = useDisputes(performanceId || '')

  // Solo puede haber una disputa abierta por marca.
  const canDispute =
    !!performanceId && !isOwnMark && !disputesLoading && !disputes.some((d: any) => d.status === 'OPEN')

  const handleVote = useCallback(async (disputeId: string, voteValue: DisputeVoteOption) => {
    try {
      await vote(disputeId, voteValue)
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }, [vote])

  const getUserVote = useCallback((dispute: any) => {
    if (!currentUserId) return null
    return dispute.votes?.find((v: any) => v.user.id === currentUserId) || null
  }, [currentUserId])

  const renderDisputeStatus = (status: string) => {
    switch (status) {
      case 'OPEN':
        return { label: 'Abierta', color: colors.warningText }
      case 'APPROVED':
        return { label: 'Aprobada', color: colors.primaryText }
      case 'REJECTED':
        return { label: 'Rechazada', color: colors.errorText }
      default:
        return { label: status, color: colors.textSecondary }
    }
  }

  return (
    <Modal visible={!!performanceId} transparent animationType="slide">
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
            Disputas de la marca
          </Text>

          {disputesLoading ? (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <ActivityIndicator color={colors.primaryText} size="large" />
            </View>
          ) : disputes.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 15 }}>
                Sin disputas para esta marca
              </Text>
            </View>
          ) : (
            <FlatList
              data={disputes}
              keyExtractor={(d: any) => d.id}
              style={{ maxHeight: 400 }}
              renderItem={({ item: dispute }: any) => {
                const userVote = getUserVote(dispute)
                const rebuttalVotes = dispute.votes?.filter((v: any) => v.vote === 'FAKE').length || 0
                const keepVotes = dispute.votes?.filter((v: any) => v.vote === 'REAL').length || 0
                const statusInfo = renderDisputeStatus(dispute.status)

                return (
                  <View style={{
                    backgroundColor: colors.background,
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                        Iniciada por {dispute.initiatedBy?.name || 'Usuario'}
                      </Text>
                      <View style={{
                        backgroundColor: statusInfo.color + '20',
                        borderRadius: 12,
                        paddingHorizontal: 10,
                        paddingVertical: 3,
                      }}>
                        <Text style={{ color: statusInfo.color, fontSize: 12, fontWeight: '500' }}>
                          {statusInfo.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 12, fontStyle: 'italic' }}>
                      "{dispute.reason}"
                    </Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                        {rebuttalVotes} refutan  ·  {keepVotes} mantienen
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 13, marginLeft: 12 }}>
                        ({dispute.votes?.length || 0} voto{(dispute.votes?.length || 0) !== 1 ? 's' : ''})
                      </Text>
                    </View>

                    {dispute.status === 'APPROVED' && (
                      <View style={{ backgroundColor: colors.success + '15', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                        <Text style={{ color: colors.primaryText, fontWeight: '500', fontSize: 13 }}>
                          Disputa aprobada — la marca ha sido refutada
                        </Text>
                      </View>
                    )}
                    {dispute.status === 'REJECTED' && (
                      <View style={{ backgroundColor: colors.error + '15', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                        <Text style={{ color: colors.errorText, fontWeight: '500', fontSize: 13 }}>
                          Disputa rechazada — la marca se mantiene
                        </Text>
                      </View>
                    )}

                    {dispute.status === 'OPEN' && (
                      <>
                        {userVote ? (
                          <View style={{
                            backgroundColor: userVote.vote === 'FAKE'
                              ? colors.error + '15'
                              : colors.success + '15',
                            borderRadius: 8,
                            padding: 10,
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}>
                            <Text style={{
                              fontWeight: '600',
                              fontSize: 13,
                              color: userVote.vote === 'FAKE' ? colors.errorText : colors.primaryText,
                            }}>
                              {userVote.vote === 'FAKE'
                                ? 'Votaste por refutar esta marca'
                                : 'Votaste por mantener esta marca'
                              }
                            </Text>
                          </View>
                        ) : (
                          <View style={{ flexDirection: 'row' }}>
                            <TouchableOpacity
                              onPress={() => handleVote(dispute.id, 'FAKE')}
                              disabled={isVoting}
                              style={{
                                flex: 1,
                                backgroundColor: colors.error,
                                borderRadius: 24,
                                paddingVertical: 12,
                                alignItems: 'center',
                                marginRight: 8,
                                opacity: isVoting ? 0.6 : 1,
                              }}
                            >
                              <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 13 }}>
                                Refutar
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleVote(dispute.id, 'REAL')}
                              disabled={isVoting}
                              style={{
                                flex: 1,
                                backgroundColor: colors.success,
                                borderRadius: 24,
                                paddingVertical: 12,
                                alignItems: 'center',
                                opacity: isVoting ? 0.6 : 1,
                              }}
                            >
                              <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 13 }}>
                                Mantener
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </>
                    )}
                  </View>
                )
              }}
            />
          )}

          {canDispute && (
            <TouchableOpacity
              onPress={onDispute}
              accessibilityRole="button"
              style={{ borderRadius: 24, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.errorText, marginBottom: 4 }}
            >
              <Text style={{ color: colors.errorText, fontWeight: '600', fontSize: 15 }}>Disputar esta marca</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={onClose} style={{ padding: 12, alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
