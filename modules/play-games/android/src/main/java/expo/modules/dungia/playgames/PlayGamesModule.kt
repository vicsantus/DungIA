package expo.modules.dungia.playgames

import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.PlayGamesSdk
import com.google.android.gms.games.SnapshotsClient
import com.google.android.gms.games.snapshot.Snapshot
import com.google.android.gms.games.snapshot.SnapshotMetadataChange
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Login do Google Play Games (v2) e Jogos Salvos. Desligado por padrão: ver README, "Play Games".
// AsyncFunction roda fora da thread principal, então dá para esperar as Tasks com Tasks.await.
class PlayGamesModule : Module() {
  private var iniciado = false

  private fun atividade() = appContext.throwingActivity.also {
    if (!iniciado) {
      PlayGamesSdk.initialize(it.applicationContext)
      iniciado = true
    }
  }

  private fun <T> esperar(t: Task<T>): T = Tasks.await(t)

  private fun autenticado() =
    esperar(PlayGames.getGamesSignInClient(atividade()).isAuthenticated()).isAuthenticated

  private fun saves() = PlayGames.getSnapshotsClient(atividade())

  // Em conflito entre aparelhos, o Play Games fica com a versão mais recente.
  private fun abrir(nome: String, criar: Boolean): Snapshot =
    esperar(saves().open(nome, criar, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)).data
      ?: throw IllegalStateException("Conflito no jogo salvo $nome")

  override fun definition() = ModuleDefinition {
    Name("DungiaPlayGames")

    // Abre a tela do Play Games se ainda não estiver conectado; volta para o app ao terminar.
    AsyncFunction<Boolean>("entrar") {
      return@AsyncFunction autenticado() ||
        esperar(PlayGames.getGamesSignInClient(atividade()).signIn()).isAuthenticated
    }

    AsyncFunction<Map<String, String>?>("jogador") {
      if (!autenticado()) return@AsyncFunction null
      val p = esperar(PlayGames.getPlayersClient(atividade()).getCurrentPlayer())
      return@AsyncFunction mapOf("id" to p.getPlayerId(), "nome" to p.getDisplayName())
    }

    // Todos os jogos salvos: nome, conteúdo (JSON) e data da última alteração no app (progressValue).
    AsyncFunction<List<Map<String, Any>>>("lerTudo") {
      val buffer = esperar(saves().load(true)).get() ?: return@AsyncFunction emptyList()
      val lista = try {
        buffer.map { it.getUniqueName() to it.getProgressValue() }
      } finally {
        buffer.release()
      }
      return@AsyncFunction lista.map { (nome, atualizado) ->
        val s = abrir(nome, false)
        val valor = String(s.getSnapshotContents().readFully(), Charsets.UTF_8)
        esperar(saves().discardAndClose(s))
        mapOf("nome" to nome, "valor" to valor, "atualizado" to atualizado.toDouble())
      }
    }

    AsyncFunction("gravar") { nome: String, valor: String, atualizado: Double ->
      val s = abrir(nome, true)
      s.getSnapshotContents().writeBytes(valor.toByteArray(Charsets.UTF_8))
      val meta = SnapshotMetadataChange.Builder()
        .setDescription("Dungia")
        .setProgressValue(atualizado.toLong())
        .build()
      esperar(saves().commitAndClose(s, meta))
      Unit
    }

    AsyncFunction("apagar") { nome: String ->
      val s = abrir(nome, false)
      val meta = s.getMetadata().freeze()
      esperar(saves().discardAndClose(s))
      esperar(saves().delete(meta))
      Unit
    }
  }
}
