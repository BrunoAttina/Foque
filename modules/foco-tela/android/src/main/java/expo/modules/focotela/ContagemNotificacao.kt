package expo.modules.focotela

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import android.os.SystemClock
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/** O foco em andamento, como o JavaScript informou. */
data class Contagem(
  /** Horário (ms) em que o foco termina. */
  val fim: Long,
  /** Emoji e nome do foco. */
  val tarefa: String,
  /** "+30 pts ao final". */
  val pontos: String,
  val aparencia: String
)

/**
 * Notificação com o tempo que falta para acabar o foco. Aparece ao bloquear a tela.
 * O relógio é um Chronometer: quem o atualiza é o sistema, sem acordar o app.
 * Ver Documentacao/contagem-tela-bloqueada.md.
 */
object ContagemNotificacao {
  private const val CANAL = "contagem"
  private const val ID = 7301

  // Quem não permitiu notificações é tratado em areNotificationsEnabled().
  @SuppressLint("MissingPermission")
  fun mostrar(ctx: Context, contagem: Contagem) {
    val falta = contagem.fim - System.currentTimeMillis()
    val gerente = NotificationManagerCompat.from(ctx)
    if (falta <= 0 || !gerente.areNotificationsEnabled()) return
    criarCanal(ctx)

    val icone = icone(ctx)
    // Para quem esconde o conteúdo das notificações na tela bloqueada: sem o nome do foco.
    val publica = NotificationCompat.Builder(ctx, CANAL)
      .setSmallIcon(icone)
      .setColor(COR)
      .setContentTitle("Foco em andamento")
      .setWhen(contagem.fim)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .build()

    val notificacao = NotificationCompat.Builder(ctx, CANAL)
      .setSmallIcon(icone)
      .setColor(COR)
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(desenho(ctx, R.layout.foque_contagem_recolhida, contagem, falta))
      .setCustomBigContentView(desenho(ctx, R.layout.foque_contagem_aberta, contagem, falta))
      .setContentTitle("Foco em andamento")
      .setContentText(contagem.tarefa)
      .setShowWhen(false)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
      .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
      .setPublicVersion(publica)
      // Some sozinha no fim, mesmo se o sistema tiver encerrado o app.
      .setTimeoutAfter(falta)
      .setContentIntent(abrirApp(ctx))
      .build()

    gerente.notify(ID, notificacao)
  }

  fun esconder(ctx: Context) = NotificationManagerCompat.from(ctx).cancel(ID)

  private val COR = 0xFF0284C7.toInt()

  private fun desenho(ctx: Context, layout: Int, contagem: Contagem, falta: Long): RemoteViews {
    val aberta = layout == R.layout.foque_contagem_aberta
    return RemoteViews(ctx.packageName, layout).apply {
      setChronometerCountDown(R.id.foque_relogio, true)
      setChronometer(R.id.foque_relogio, SystemClock.elapsedRealtime() + falta, null, true)
      setTextViewText(R.id.foque_tarefa, if (aberta) contagem.tarefa else "${contagem.pontos.removeSuffix(" ao final")} · ${contagem.tarefa}")
      if (aberta) setTextViewText(R.id.foque_pontos, contagem.pontos)
      setImageViewResource(R.id.foque_foca, foca(contagem.aparencia))
    }
  }

  private fun foca(aparencia: String): Int = when (aparencia) {
    "bebe" -> R.drawable.foque_contagem_bebe
    "careca" -> R.drawable.foque_contagem_careca
    "ninja" -> R.drawable.foque_contagem_ninja
    "princesa" -> R.drawable.foque_contagem_princesa
    else -> R.drawable.foque_contagem_padrao
  }

  /** O ícone que o plugin do expo-notifications põe no app; sem ele, o do próprio app. */
  @SuppressLint("DiscouragedApi")
  private fun icone(ctx: Context): Int =
    ctx.resources.getIdentifier("notification_icon", "drawable", ctx.packageName)
      .takeIf { it != 0 } ?: ctx.applicationInfo.icon

  private fun abrirApp(ctx: Context): PendingIntent? {
    val intent = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return null
    return PendingIntent.getActivity(ctx, ID, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  private fun criarCanal(ctx: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    // Importância normal, mas muda: as "silenciosas" alguns celulares escondem da tela bloqueada.
    val canal = NotificationChannel(CANAL, "Contagem na tela bloqueada", NotificationManager.IMPORTANCE_DEFAULT).apply {
      setSound(null, null)
      enableVibration(false)
      setShowBadge(false)
    }
    ctx.getSystemService(NotificationManager::class.java)?.createNotificationChannel(canal)
  }
}
