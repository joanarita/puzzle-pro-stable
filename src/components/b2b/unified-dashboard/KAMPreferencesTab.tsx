import { useState, useEffect } from 'react';
import { Bell, Clock, Moon, Mail, MessageSquare, Phone, Calendar } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useKAMAlertPreferences } from '@/hooks/useKAMAlertPreferences';
import { Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';

export function KAMPreferencesTab() {
  const {
    preferences,
    isLoading,
    updatePreferences,
    isUpdating,
    snoozeFor1Hour,
    snoozeUntilTomorrow,
    clearSnooze,
  } = useKAMAlertPreferences();

  const [localPrefs, setLocalPrefs] = useState(preferences);
  const [customSnooze, setCustomSnooze] = useState('');

  useEffect(() => {
    if (preferences) {
      setLocalPrefs(preferences);
    }
  }, [preferences]);

  if (isLoading || !localPrefs) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleSave = () => {
    updatePreferences(localPrefs);
  };

  const handleCustomSnooze = () => {
    if (customSnooze) {
      updatePreferences({ snooze_until: new Date(customSnooze).toISOString() });
      setCustomSnooze('');
    }
  };

  const isCurrentlySnoozed = localPrefs.snooze_until && new Date(localPrefs.snooze_until) > new Date();

  return (
    <div className="space-y-6">
      {/* Canais Pessoais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Canais Pessoais
          </CardTitle>
          <CardDescription>
            Configure os canais pelos quais deseja receber notificações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-muted-foreground" />
              <Label htmlFor="in-app">Notificações In-App</Label>
            </div>
            <Switch
              id="in-app"
              checked={localPrefs.channel_prefs.in_app}
              onCheckedChange={(checked) =>
                setLocalPrefs({
                  ...localPrefs,
                  channel_prefs: { ...localPrefs.channel_prefs, in_app: checked },
                })
              }
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-muted-foreground" />
                <Label htmlFor="telegram">Telegram</Label>
              </div>
              <Switch
                id="telegram"
                checked={localPrefs.channel_prefs.telegram}
                onCheckedChange={(checked) =>
                  setLocalPrefs({
                    ...localPrefs,
                    channel_prefs: { ...localPrefs.channel_prefs, telegram: checked },
                  })
                }
              />
            </div>
            {localPrefs.channel_prefs.telegram && (
              <div className="ml-6">
                <Label htmlFor="telegram-chat-id" className="text-xs text-muted-foreground">
                  ID/Chat do Telegram
                </Label>
                <Input
                  id="telegram-chat-id"
                  placeholder="@seuusername ou ID do chat"
                  value={localPrefs.channel_prefs.telegram_chat_id || ''}
                  onChange={(e) =>
                    setLocalPrefs({
                      ...localPrefs,
                      channel_prefs: {
                        ...localPrefs.channel_prefs,
                        telegram_chat_id: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <Label htmlFor="email">Email</Label>
            </div>
            <Switch
              id="email"
              checked={localPrefs.channel_prefs.email}
              onCheckedChange={(checked) =>
                setLocalPrefs({
                  ...localPrefs,
                  channel_prefs: { ...localPrefs.channel_prefs, email: checked },
                })
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <Label htmlFor="sms">SMS</Label>
            </div>
            <Switch
              id="sms"
              checked={localPrefs.channel_prefs.sms}
              onCheckedChange={(checked) =>
                setLocalPrefs({
                  ...localPrefs,
                  channel_prefs: { ...localPrefs.channel_prefs, sms: checked },
                })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Horário Pessoal (DND) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="w-5 h-5" />
            Não Perturbe (DND)
          </CardTitle>
          <CardDescription>
            Configure um período em que não deseja receber notificações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="dnd-enabled">Ativar Modo Não Perturbe</Label>
            <Switch
              id="dnd-enabled"
              checked={localPrefs.dnd.enabled}
              onCheckedChange={(checked) =>
                setLocalPrefs({
                  ...localPrefs,
                  dnd: { ...localPrefs.dnd, enabled: checked },
                })
              }
            />
          </div>

          {localPrefs.dnd.enabled && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dnd-start">Início</Label>
                <Input
                  id="dnd-start"
                  type="time"
                  value={localPrefs.dnd.start_time}
                  onChange={(e) =>
                    setLocalPrefs({
                      ...localPrefs,
                      dnd: { ...localPrefs.dnd, start_time: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dnd-end">Fim</Label>
                <Input
                  id="dnd-end"
                  type="time"
                  value={localPrefs.dnd.end_time}
                  onChange={(e) =>
                    setLocalPrefs({
                      ...localPrefs,
                      dnd: { ...localPrefs.dnd, end_time: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Snooze */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Adiar Notificações (Snooze)
          </CardTitle>
          <CardDescription>
            Silencie temporariamente todas as notificações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isCurrentlySnoozed && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm">
                Notificações adiadas até:{' '}
                <strong>
                  {format(new Date(localPrefs.snooze_until!), 'dd/MM/yyyy HH:mm')}
                </strong>
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={clearSnooze}
                className="mt-2"
              >
                Cancelar Snooze
              </Button>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={snoozeFor1Hour}>
              Snooze 1h
            </Button>
            <Button variant="outline" onClick={snoozeUntilTomorrow}>
              Snooze até amanhã
            </Button>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="custom-snooze">Snooze Personalizado</Label>
            <div className="flex gap-2">
              <Input
                id="custom-snooze"
                type="datetime-local"
                value={customSnooze}
                onChange={(e) => setCustomSnooze(e.target.value)}
              />
              <Button onClick={handleCustomSnooze} disabled={!customSnooze}>
                Aplicar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resumos Pessoais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Resumos Pessoais
          </CardTitle>
          <CardDescription>
            Configure resumos periódicos das suas notificações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Daily Digest */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="daily-enabled"
                checked={localPrefs.digest_prefs?.daily_enabled || false}
                onCheckedChange={(checked) =>
                  setLocalPrefs({
                    ...localPrefs,
                    digest_prefs: {
                      ...localPrefs.digest_prefs,
                      daily_enabled: checked as boolean,
                    },
                  })
                }
              />
              <Label htmlFor="daily-enabled" className="cursor-pointer">
                Resumo Diário
              </Label>
            </div>

            {localPrefs.digest_prefs?.daily_enabled && (
              <div className="ml-6 space-y-2">
                <Label htmlFor="daily-time" className="text-xs text-muted-foreground">
                  Hora de Envio
                </Label>
                <Input
                  id="daily-time"
                  type="time"
                  value={localPrefs.digest_prefs?.daily_time || '09:00'}
                  onChange={(e) =>
                    setLocalPrefs({
                      ...localPrefs,
                      digest_prefs: {
                        ...localPrefs.digest_prefs,
                        daily_time: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}
          </div>

          <Separator />

          {/* Weekly Digest */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="weekly-enabled"
                checked={localPrefs.digest_prefs?.weekly_enabled || false}
                onCheckedChange={(checked) =>
                  setLocalPrefs({
                    ...localPrefs,
                    digest_prefs: {
                      ...localPrefs.digest_prefs,
                      weekly_enabled: checked as boolean,
                    },
                  })
                }
              />
              <Label htmlFor="weekly-enabled" className="cursor-pointer">
                Resumo Semanal
              </Label>
            </div>

            {localPrefs.digest_prefs?.weekly_enabled && (
              <div className="ml-6 space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="weekly-day" className="text-xs text-muted-foreground">
                    Dia da Semana
                  </Label>
                  <Select
                    value={String(localPrefs.digest_prefs?.weekly_day || 1)}
                    onValueChange={(value) =>
                      setLocalPrefs({
                        ...localPrefs,
                        digest_prefs: {
                          ...localPrefs.digest_prefs,
                          weekly_day: parseInt(value),
                        },
                      })
                    }
                  >
                    <SelectTrigger id="weekly-day">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Domingo</SelectItem>
                      <SelectItem value="1">Segunda</SelectItem>
                      <SelectItem value="2">Terça</SelectItem>
                      <SelectItem value="3">Quarta</SelectItem>
                      <SelectItem value="4">Quinta</SelectItem>
                      <SelectItem value="5">Sexta</SelectItem>
                      <SelectItem value="6">Sábado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weekly-time" className="text-xs text-muted-foreground">
                    Hora de Envio
                  </Label>
                  <Input
                    id="weekly-time"
                    type="time"
                    value={localPrefs.digest_prefs?.weekly_time || '09:00'}
                    onChange={(e) =>
                      setLocalPrefs({
                        ...localPrefs,
                        digest_prefs: {
                          ...localPrefs.digest_prefs,
                          weekly_time: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isUpdating}>
          {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Guardar Preferências
        </Button>
      </div>
    </div>
  );
}
